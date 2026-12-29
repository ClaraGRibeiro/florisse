import { createPdf, type PdfImage } from "./pdf";

/**
 * O servidor entrega os SVGs e o navegador transforma cada um em JPEG.
 * Assim a tipografia usa as fontes do dispositivo: servidores como a Vercel
 * não têm fontes instaladas, e o texto viraria □□□□.
 *
 * O SVG vem declarado em 2× o tamanho do desenho (2160 px de largura), então o
 * raster sai em ~260 dpi numa página de largura A4: aguenta o zoom sem pixelar.
 */
async function rasterizeSvg(svg: string): Promise<{
  blob: Blob;
  width: number;
  height: number;
}> {
  const objectUrl = URL.createObjectURL(
    new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
  );

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();

      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error("Falha ao renderizar a imagem."));
      element.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = image.width || 1080;
    canvas.height = image.height || 1400;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Navegador não suporta gerar a imagem.");
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", 0.85);
    });

    if (!blob) {
      throw new Error("Falha ao converter a imagem.");
    }

    return { blob, width: canvas.width, height: canvas.height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function toPdfImage(raster: {
  blob: Blob;
  width: number;
  height: number;
}): Promise<PdfImage> {
  return {
    data: new Uint8Array(await raster.blob.arrayBuffer()),
    width: raster.width,
    height: raster.height,
  };
}

type FolhetoResponse = {
  count: number;
  indexes: number[];
  page: number;
  pages: number;
  folhetoSvg: string;
};

type CardResponse = {
  name: string;
  svg: string;
};

type ContactResponse = {
  svg: string;
};

type ShowcaseResponse = {
  page: number;
  pages: number;
  svg: string;
};

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Falha ao gerar o folheto.");
  }

  return (await response.json()) as T;
}

type FlyerPage = {
  svg: string;
  name: string;
};

/**
 * Quais tipos de página entram no folheto. Cada um é opcional: quem só quer
 * mostrar o mostruário, por exemplo, desmarca o folheto e os cards.
 */
export type FlyerSections = {
  folheto: boolean;
  cards: boolean;
  showcase: boolean;
  contact: boolean;
};

export const DEFAULT_FLYER_SECTIONS: FlyerSections = {
  folheto: true,
  cards: true,
  showcase: true,
  contact: true,
};

/**
 * Monta as páginas do folheto na mesma ordem do PDF: páginas do folheto (de 6
 * em 6 peças), um card por peça, o mostruário "Sob encomenda" e, no final, a
 * página "Entre em contato" — só os tipos marcados em `sections`. `indices` são
 * os índices da lista de peças prontas (vazio = todas).
 */
async function collectFlyerPages(
  indices: number[],
  sections: FlyerSections,
): Promise<FlyerPage[]> {
  const query = new URLSearchParams();

  if (indices.length > 0) {
    query.set("itens", indices.join(","));
  }

  const folhetoUrl = (page: number) => {
    const params = new URLSearchParams(query);

    if (page > 0) {
      params.set("page", String(page));
    }

    return `/api/folheto${params.size > 0 ? `?${params.toString()}` : ""}`;
  };

  // O mostruário também vem fatiado: a primeira resposta diz quantas páginas há.
  const showcaseUrl = (page: number) => `/api/folheto/encomenda?page=${page}`;

  const [folhetoPages, cards, showcase, contact] = await Promise.all([
    // Cada pedaço do folheto vem numa resposta separada, igual aos cards.
    sections.folheto && indices.length > 0
      ? fetchJson<FolhetoResponse>(folhetoUrl(0)).then(async (first) => {
          const otherPages = await Promise.all(
            Array.from({ length: first.pages - 1 }, (_, page) =>
              fetchJson<FolhetoResponse>(folhetoUrl(page + 1)),
            ),
          );

          return [
            { svg: first.folhetoSvg, name: "folheto-1" },
            ...otherPages.map((folheto, position) => ({
              svg: folheto.folhetoSvg,
              name: `folheto-${position + 2}`,
            })),
          ];
        })
      : Promise.resolve([] as FlyerPage[]),
    sections.cards
      ? Promise.all(
          indices.map((index) =>
            fetchJson<CardResponse>(`/api/folheto/card?item=${index}`),
          ),
        )
      : Promise.resolve([] as FlyerPage[]),
    sections.showcase
      ? fetchJson<ShowcaseResponse>(showcaseUrl(0)).then(async (showcase) => {
          const rest = await Promise.all(
            Array.from({ length: showcase.pages - 1 }, (_, page) =>
              fetchJson<ShowcaseResponse>(showcaseUrl(page + 1)),
            ),
          );

          return [showcase, ...rest].map((page, position) => ({
            svg: page.svg,
            name: `encomenda-${position + 1}`,
          }));
        })
      : Promise.resolve([] as FlyerPage[]),
    sections.contact
      ? fetchJson<ContactResponse>("/api/folheto/contact").then((contact) => [
          { svg: contact.svg, name: "contato" },
        ])
      : Promise.resolve([] as FlyerPage[]),
  ]);

  // Folheto (1+ páginas), um card por peça, o mostruário e o contato no final.
  return [...folhetoPages, ...cards, ...showcase, ...contact];
}

/**
 * Baixa o folheto + um card por peça pronta e entrega tudo num PDF: as páginas
 * marcadas em `sections` (folheto de 6 em 6 peças, um card por peça, o
 * mostruário "Sob encomenda" e a página "Entre em contato" com os QR de
 * WhatsApp, Instagram, site e Pix). `indices` são os índices da lista de peças
 * prontas (vazio = todas).
 */
export async function downloadReadyPackage(
  indices: number[],
  sections: FlyerSections,
  onProgress?: (pages: number, total: number) => void,
): Promise<number> {
  const pages = await collectFlyerPages(indices, sections);

  if (pages.length === 0) {
    return 0;
  }

  const total = pages.length;
  const images: PdfImage[] = new Array(total);

  // Poucas páginas por vez: cada raster de 2160 px ocupa bastante memória.
  const concurrency = Math.min(3, total);
  let next = 0;
  let done = 0;

  const workers = Array.from({ length: concurrency }, async () => {
    while (next < total) {
      const index = next++;
      images[index] = await toPdfImage(await rasterizeSvg(pages[index].svg));
      done += 1;
      onProgress?.(done, total);
    }
  });

  await Promise.all(workers);

  const pdf = createPdf(images);
  const objectUrl = URL.createObjectURL(
    new Blob([pdf], { type: "application/pdf" }),
  );

  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = "folheto-pronta-entrega.pdf";
  anchor.click();

  URL.revokeObjectURL(objectUrl);

  return images.length;
}

/**
 * Baixa cada página do folheto como um JPEG separado (sem zip): as páginas do
 * folheto, um card por peça, o mostruário "Sob encomenda" e a página de contato.
 * Cada arquivo é o mesmo raster que entra no PDF (2160 px de largura, JPEG 0.85),
 * então a imagem é idêntica à página. O navegador não consegue escolher pasta,
 * então os arquivos caem na pasta de downloads. Os downloads são escalonados
 * porque o Chrome corta vários downloads disparados de uma só vez.
 */
export async function downloadReadyImages(
  indices: number[],
  sections: FlyerSections,
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  const pages = await collectFlyerPages(indices, sections);

  if (pages.length === 0) {
    return 0;
  }

  let saved = 0;

  for (const [position, page] of pages.entries()) {
    try {
      const raster = await rasterizeSvg(page.svg);
      const objectUrl = URL.createObjectURL(raster.blob);

      const anchor = document.createElement("a");
      // Número da página na ordem do PDF para manter a sequência ao baixar.
      const number = String(position + 1).padStart(2, "0");

      anchor.href = objectUrl;
      anchor.download = `${number}-${page.name}.jpg`;
      anchor.click();

      URL.revokeObjectURL(objectUrl);
      saved += 1;
    } catch {
      // Página indisponível: segue com as demais.
    }

    onProgress?.(saved, pages.length);

    // Intervalo curto para o navegador não bloquear o download seguinte.
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  return saved;
}
