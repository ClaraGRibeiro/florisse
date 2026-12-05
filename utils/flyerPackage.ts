import { createZip } from "./zip";

/**
 * O servidor entrega os SVGs e o navegador transforma cada um em JPEG.
 * Assim a tipografia usa as fontes do dispositivo: servidores como a Vercel
 * não têm fontes instaladas, e o texto viraria □□□□.
 */
async function rasterizeSvg(svg: string): Promise<Uint8Array<ArrayBuffer>> {
  const objectUrl = URL.createObjectURL(
    new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
  );

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();

      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Falha ao renderizar a imagem."));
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
      canvas.toBlob(resolve, "image/jpeg", 0.92);
    });

    if (!blob) {
      throw new Error("Falha ao converter a imagem.");
    }

    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

type PackageResponse = {
  count: number;
  folhetoSvg: string;
  cards: { name: string; svg: string }[];
};

/**
 * Baixa o folheto + um card por peça pronta e entrega tudo num ZIP.
 * `indices` são os índices da lista de peças prontas (vazio = todas).
 */
export async function downloadReadyPackage(indices: number[]): Promise<number> {
  const query = new URLSearchParams();

  if (indices.length > 0) {
    query.set("itens", indices.join(","));
  }

  const response = await fetch(
    `/api/folheto${query.size > 0 ? `?${query.toString()}` : ""}`,
  );

  if (!response.ok) {
    throw new Error("Falha ao gerar o pacote de imagens.");
  }

  const data = (await response.json()) as PackageResponse;

  const entries = [
    {
      name: "folheto-pronta-entrega.jpg",
      data: await rasterizeSvg(data.folhetoSvg),
    },
  ];

  for (const card of data.cards) {
    entries.push({ name: card.name, data: await rasterizeSvg(card.svg) });
  }

  const zip = createZip(entries);
  const objectUrl = URL.createObjectURL(
    new Blob([zip], { type: "application/zip" }),
  );

  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = "cards-pronta-entrega.zip";
  anchor.click();

  URL.revokeObjectURL(objectUrl);

  return entries.length;
}
