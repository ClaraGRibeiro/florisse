export type PdfImage = {
  data: Uint8Array;
  width: number;
  height: number;
};

// Largura de A4, em pontos (1 pt = 1/72 de polegada).
const PAGE_WIDTH = 595.28;

/**
 * PDF mínimo, sem dependência (funciona no navegador e no Node): cada página
 * tem a proporção da própria imagem, sempre com largura de A4 — o folheto é
 * alto demais para uma folha e, forçado em A4, o texto viraria minúsculo.
 * Primeira página: folheto. Páginas seguintes: um card por peça e, no final,
 * a página de contato.
 */
export function createPdf(images: PdfImage[]): Uint8Array<ArrayBuffer> {
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let offset = 0;

  const push = (text: string): void => {
    const bytes = new TextEncoder().encode(text);

    parts.push(bytes);
    offset += bytes.length;
  };

  const pushBytes = (bytes: Uint8Array): void => {
    parts.push(bytes);
    offset += bytes.length;
  };

  const object = (id: number, body: string): void => {
    offsets[id] = offset;

    push(`${id} 0 obj\n${body}\nendobj\n`);
  };

  push("%PDF-1.5\n%âãÏÓ\n");

  // Objetos: 1 = catálogo, 2 = páginas, 3 = informações, e três por imagem
  // (página, conteúdo, imagem).
  const pageIds: number[] = [];

  for (const [index, image] of images.entries()) {
    const pageId = 4 + index * 3;
    const contentId = pageId + 1;
    const imageId = pageId + 2;

    pageIds.push(pageId);

    const scale = PAGE_WIDTH / image.width;
    const pageHeight = image.height * scale;

    const content = `q\n${PAGE_WIDTH} 0 0 ${pageHeight.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;

    object(
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${pageHeight.toFixed(2)}] ` +
        `/Resources << /XObject << /Im0 ${imageId} 0 R >> >> ` +
        `/Contents ${contentId} 0 R >>`,
    );

    object(
      contentId,
      `<< /Length ${content.length} >>\nstream\n${content}endstream`,
    );

    offsets[imageId] = offset;
    push(
      `${imageId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image /Width ${image.width} ` +
        `/Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 ` +
        `/Filter /DCTDecode /Length ${image.data.length} >>\nstream\n`,
    );
    pushBytes(image.data);
    push("\nendstream\nendobj\n");
  }

  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(
    2,
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] ` +
      `/Count ${pageIds.length} >>`,
  );
  object(3, "<< /Title (Pronta Entrega) /Creator (Florisse) >>");

  const totalObjects = 3 + images.length * 3;
  const xrefOffset = offset;

  push("xref\n");
  push(`0 ${totalObjects + 1}\n`);
  push("0000000000 00000 f\r\n");

  for (let id = 1; id <= totalObjects; id++) {
    push(`${String(offsets[id]).padStart(10, "0")} 00000 n\r\n`);
  }

  push(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\n` +
      `startxref\n${xrefOffset}\n%%EOF\n`,
  );

  const pdf = new Uint8Array(
    parts.reduce((total, part) => total + part.length, 0),
  );

  let position = 0;

  for (const part of parts) {
    pdf.set(part, position);
    position += part.length;
  }

  return pdf;
}
