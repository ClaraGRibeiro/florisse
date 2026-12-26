import { createPdf, type PdfImage } from "./pdf";

/**
 * O servidor entrega os SVGs e o navegador transforma cada um em JPEG.
 * Assim a tipografia usa as fontes do dispositivo: servidores como a Vercel
 * não têm fontes instaladas, e o texto viraria □□□□.
 *
 * O SVG vem declarado em 2× o tamanho do desenho (2160 px de largura), então o
 * raster sai em ~260 dpi numa página de largura A4: aguenta o zoom sem pixelar.
 */
async function rasterizeSvg(svg: string): Promise<PdfImage> {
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

    return {
      data: new Uint8Array(await blob.arrayBuffer()),
      width: canvas.width,
      height: canvas.height,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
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

/**
 * Baixa o folheto + um card por peça pronta e entrega tudo num PDF: páginas do
 * folheto (de 6 em 6 peças), um card por peça, o mostruário "Sob encomenda" e,
 * no final, a página "Entre em contato" com os QR de WhatsApp, Instagram, site
 * e Pix. `indices` são os índices da lista de peças prontas (vazio = todas).
 */
export async function downloadReadyPackage(
  indices: number[],
  onProgress?: (pages: number, total: number) => void,
): Promise<number> {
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

  const first = await fetchJson<FolhetoResponse>(folhetoUrl(0));

  const [otherPages, cards, showcase, contact] = await Promise.all([
    // Cada pedaço do folheto vem numa resposta separada, igual aos cards.
    Promise.all(
      Array.from({ length: first.pages - 1 }, (_, page) =>
        fetchJson<FolhetoResponse>(folhetoUrl(page + 1)).then(
          (folheto) => folheto.folhetoSvg,
        ),
      ),
    ),
    Promise.all(
      first.indexes.map((index) =>
        fetchJson<CardResponse>(`/api/folheto/card?item=${index}`).then(
          (card) => card.svg,
        ),
      ),
    ),
    fetchJson<ShowcaseResponse>(showcaseUrl(0)).then(async (showcase) => {
      const rest = await Promise.all(
        Array.from({ length: showcase.pages - 1 }, (_, page) =>
          fetchJson<ShowcaseResponse>(showcaseUrl(page + 1)).then(
            (pageData) => pageData.svg,
          ),
        ),
      );

      return [showcase.svg, ...rest];
    }),
    fetchJson<ContactResponse>("/api/folheto/contact"),
  ]);

  // Folheto (1+ páginas), um card por peça, o mostruário e o contato no final.
  const svgs = [first.folhetoSvg, ...otherPages, ...cards, ...showcase];

  svgs.push(contact.svg);

  const total = svgs.length;
  const images: PdfImage[] = new Array(total);

  // Poucas páginas por vez: cada raster de 2160 px ocupa bastante memória.
  const concurrency = Math.min(3, total);
  let next = 0;
  let done = 0;

  const workers = Array.from({ length: concurrency }, async () => {
    while (next < total) {
      const index = next++;
      images[index] = await rasterizeSvg(svgs[index]);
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
