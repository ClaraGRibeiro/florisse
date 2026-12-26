import path from "node:path";
import { readFile } from "node:fs/promises";
import sharp from "sharp";

import {
  BRAND,
  CITY,
  PIX_KEY,
  PIX_NAME,
  SLOGAN,
  WHATSAPP_NUMBER,
} from "@/data/config";
import { getColorHex } from "@/lib/colors";
import {
  countShowcasePages,
  getShowcaseItems,
  SHOWCASE_COLUMNS,
  SHOWCASE_PAGE_SIZE,
} from "@/lib/folhetoSelection";
import { getProductByName } from "@/lib/products";
import { ReadyProduct } from "@/types/product";
import { formatColor } from "@/utils/format";

const WIDTH = 1080;
// O SVG desenhado em 1080 é rasterizado em 2× (2160 px) para o PDF: as fotos
// precisam ser embutidas em 2× o tamanho de exibição, senão o zoom não teria
// detalhe real — só pixels interpolados.
const DETAIL_SCALE = 2;
const PAD = 32;
const GAP = 18;
const HEADER_HEIGHT = 210;
const FOOTER_HEIGHT = 104;

// Fotos 2:3, a mesma proporção das imagens do site: todo o folheto sai
// padronizado e o produto ocupa a maior parte do card.
const IMAGE_RATIO = 3 / 2;

// 6 peças por página (3 colunas × 2 linhas). Menos peças por página = card
// maior, letra maior. O folheto é lido no celular, muitas vezes por pessoas
// com visão reduzida.
const GRID_COLUMNS = 3;
const GRID_ROWS = 2;

// Tinta e bolhas mais fortes: contraste para leitura em tela pequena.
const PALETTE = {
  background: "#f7efe4",
  card: "#fbf6ee",
  foreground: "#33231a",
  muted: "#6f5c4b",
  primary: "#c2643b",
  primaryDeep: "#a4472a",
  secondary: "#5f7043",
  border: "rgba(61, 43, 31, 0.22)",
};

// Respiro entre cards do mostruário "Sob encomenda" (colunas e linhas).
const ROW_GAP = 20;
const BAND_GAP = 24;

// Respiração dentro do card (foto → nome → tamanho → cor → preço e
// disponibilidade), tudo em corpo grande. Cada passo é maior que a fonte da
// linha anterior: sem isso, nome, tamanho e cor ficam colados e o card parece
// apertado.
const SPACING = {
  imageGap: 22,
  nameOffset: 26,
  nameLineStep: 26,
  nameSizeGap: 24,
  sizeLineStep: 27,
  sizeColorGap: 24,
  colorLine: 20,
  colorPillGap: 26,
  pillHeight: 46,
  bottomPad: 16,
};

// Mostruário "Sob encomenda": texto grande também, preço em destaque. Aqui não
// aparece lista de cores — cada modelo é mostrado uma vez, e a cor se combina no
// WhatsApp.
const SHOWCASE_SPACING = {
  textGap: 24,
  nameLineStep: 26,
  namePriceGap: 22,
  priceLine: 22,
  bottomPad: 12,
};

const SERIF = "Georgia, 'Times New Roman', 'DejaVu Serif', serif";
const SANS =
  "Inter, 'Segoe UI', 'Helvetica Neue', Arial, 'DejaVu Sans', sans-serif";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatPrice(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function wrapText(text: string, maxChars: number, maxLines = 2): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];

  let line = "";

  for (const word of words) {
    if (!line) {
      line = word;
    } else if (line.length + word.length + 1 <= maxChars) {
      line += ` ${word}`;
    } else {
      lines.push(line);
      line = word;
    }
  }

  if (line) {
    lines.push(line);
  }

  if (lines.length <= maxLines) {
    return lines;
  }

  const trimmed = lines.slice(0, maxLines);
  trimmed[maxLines - 1] = `${trimmed[maxLines - 1].slice(0, maxChars - 1)}…`;

  return trimmed;
}

function wrapSizeText(text: string, maxChars: number): string[] {
  if (text.length <= maxChars) {
    return [text];
  }

  const plusIndex = text.indexOf(" + ");

  if (plusIndex !== -1) {
    const first = text.slice(0, plusIndex);
    const second = text.slice(plusIndex + 1);

    if (first.length <= maxChars && second.length <= maxChars) {
      return [first, second];
    }
  }

  return wrapText(text, maxChars, 2);
}

const thumbnailCache = new Map<string, string | null>();

async function readPublicFile(url: string): Promise<Buffer | null> {
  const filePath = path.join(process.cwd(), "public", url.replace(/^\/+/, ""));

  try {
    return await readFile(filePath);
  } catch {
    return null;
  }
}

async function loadThumbnail(
  url: string,
  width: number,
  height: number,
): Promise<string | null> {
  const key = `${url}|${width}|${height}`;

  if (thumbnailCache.has(key)) {
    return thumbnailCache.get(key) ?? null;
  }

  const file = await readPublicFile(url);

  if (!file) {
    thumbnailCache.set(key, null);
    return null;
  }

  try {
    const buffer = await sharp(file)
      .resize(width, height, { fit: "cover" })
      .jpeg({ quality: 82 })
      .toBuffer();

    const dataUrl = `data:image/jpeg;base64,${buffer.toString("base64")}`;

    thumbnailCache.set(key, dataUrl);

    return dataUrl;
  } catch {
    thumbnailCache.set(key, null);
    return null;
  }
}

// QR codes já prontos (gerados pelo banco/Instagram/etc.): entram no folheto
// sem re-compressão, só convertidos em data URL.
async function loadAsset(url: string): Promise<string | null> {
  const file = await readPublicFile(url);

  if (!file) {
    return null;
  }

  return `data:image/jpeg;base64,${file.toString("base64")}`;
}

// Mesma geometria de utils/gradient.ts (getGradient): faixas duras em diagonal
// (135deg), uma por cor, para o swatch ficar dividido entre as cores.
function gradientDef(id: string, hex: string[]): string {
  if (hex.length === 1) {
    return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hex[0]}"/><stop offset="1" stop-color="${hex[0]}"/></linearGradient>`;
  }

  const step = 1 / hex.length;

  const stops = hex.map(
    (color, index) =>
      `<stop offset="${(index * step).toFixed(3)}" stop-color="${color}"/><stop offset="${((index + 1) * step).toFixed(3)}" stop-color="${color}"/>`,
  );

  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${stops.join("")}</linearGradient>`;
}

// Linha "desenhada à mão": ondulação com pontinhos, como um ponto de costura.
function wavyLine(x1: number, x2: number, y: number, amplitude = 5): string {
  const segments = 16;
  const step = (x2 - x1) / segments;

  let d = `M ${x1} ${y}`;

  for (let index = 0; index < segments; index += 1) {
    const dir = index % 2 === 0 ? -1 : 1;

    d += ` Q ${(x1 + index * step + step / 2).toFixed(2)} ${(y + dir * amplitude).toFixed(2)} ${(x1 + (index + 1) * step).toFixed(2)} ${y}`;
  }

  return d;
}

export async function buildFlyerSvg(
  items: ReadyProduct[],
  meta: { badgeCount: number; page: number; pages: number } = {
    badgeCount: items.length,
    page: 0,
    pages: 1,
  },
): Promise<string> {
  const cardWidth = Math.floor(
    (WIDTH - PAD * 2 - GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS,
  );
  const inset = 12;
  const imageWidth = cardWidth - inset * 2;
  const imageHeight = Math.round(imageWidth * IMAGE_RATIO);

  // Corpo grande: nome, tamanho, preço e quantidade são o que precisa ser lido
  // de longe, sem esforço. O nome vem um pouco menor: o tamanho em cm é a
  // informação que mais pesa na decisão.
  const nameSize = 22;
  const sizeMetaSize = 21;
  const colorMetaSize = 16;
  const priceSize = 27;
  const qtySize = 17;

  const defs: string[] = [
    `<clipPath id="folheto-logo"><circle cx="${PAD + 40}" cy="74" r="40"/></clipPath>`,
    `<filter id="folheto-shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#3d2b1f" flood-opacity="0.12"/></filter>`,
  ];

  const prepared = await Promise.all(
    items.map(async (item, index) => {
      const gradientId = `folheto-grad-${index}`;
      const colorHex = getColorHex(item.readyColor);

      defs.push(gradientDef(gradientId, colorHex));

      const image = item.images[item.readyColor]?.[0]?.url;
      const thumbnail = image
        ? await loadThumbnail(
            image,
            imageWidth * DETAIL_SCALE,
            imageHeight * DETAIL_SCALE,
          )
        : null;

      const colorText = formatColor(item.readyColor);
      const sizeLines = wrapSizeText(
        item.readySize,
        Math.floor((cardWidth - 28) / (sizeMetaSize * 0.55)),
      );

      return {
        item,
        thumbnail,
        gradientId,
        nameLines: wrapText(
          item.name,
          Math.floor((cardWidth - 28) / (nameSize * 0.55)),
          2,
        ),
        sizeLines,
        colorText,
        price: formatPrice(item.readyPrice),
        quantity: item.readyQuantity,
      };
    }),
  );

  const logo = await loadThumbnail(
    "/logo.webp",
    80 * DETAIL_SCALE,
    80 * DETAIL_SCALE,
  );

  const rows = Math.max(1, Math.ceil(prepared.length / GRID_COLUMNS));

  const rowHeights: number[] = [];

  for (let row = 0; row < rows; row++) {
    const slice = prepared.slice(
      row * GRID_COLUMNS,
      (row + 1) * GRID_COLUMNS,
    );
    const longestName = Math.max(...slice.map((card) => card.nameLines.length));
    const longestSize = Math.max(...slice.map((card) => card.sizeLines.length));

    const textStrip =
      SPACING.nameOffset +
      (longestName - 1) * SPACING.nameLineStep +
      SPACING.nameSizeGap +
      (longestSize - 1) * SPACING.sizeLineStep +
      SPACING.sizeColorGap +
      SPACING.colorLine +
      SPACING.colorPillGap +
      SPACING.pillHeight +
      SPACING.bottomPad;

    rowHeights.push(imageHeight + SPACING.imageGap + textStrip);
  }

  // Todas as páginas reservam as 2 linhas, mesmo quando a última tem menos
  // peças: o folheto inteiro mantém a mesma proporção (nunca vira uma página
  // mais baixa que larga) e o grid fica centralizado no espaço que sobra.
  const fullRows = Math.max(rows, GRID_ROWS);
  const tallestRow = Math.max(...rowHeights);

  const usedGridHeight =
    rowHeights.reduce((total, height) => total + height, 0) + GAP * (rows - 1);
  const gridHeight =
    usedGridHeight + (fullRows - rows) * (tallestRow + GAP);
  const height = HEADER_HEIGHT + gridHeight + FOOTER_HEIGHT;

  const gridTop =
    HEADER_HEIGHT + Math.floor((gridHeight - usedGridHeight) / 2);

  const rowTops: number[] = [];

  for (let row = 0; row < rows; row++) {
    rowTops.push(
      gridTop +
        rowHeights.slice(0, row).reduce((total, height) => total + height, 0) +
        GAP * row,
    );
  }

  const cards: string[] = [];

  for (const [index, card] of prepared.entries()) {
    const row = Math.floor(index / GRID_COLUMNS);
    const column = index % GRID_COLUMNS;
    // Linha incompleta (a última, quase sempre): os cards ficam centralizados.
    const inRow = Math.min(GRID_COLUMNS, prepared.length - row * GRID_COLUMNS);
    const rowWidth = inRow * cardWidth + GAP * (inRow - 1);
    const x = (WIDTH - rowWidth) / 2 + column * (cardWidth + GAP);
    const y = rowTops[row];
    const cardHeight = rowHeights[row];
    const clipId = `folheto-clip-${index}`;

    defs.push(
      `<clipPath id="${clipId}"><rect x="${x + inset}" y="${y + inset}" width="${imageWidth}" height="${imageHeight}" rx="16"/></clipPath>`,
    );

    const textTop = y + imageHeight + SPACING.imageGap;
    const priceWidth = Math.round(card.price.length * (priceSize * 0.55) + 26);
    const qtyText =
      card.quantity === 1 ? "1 disponível" : `${card.quantity} disponíveis`;
    const qtyWidth = Math.round(qtyText.length * (qtySize * 0.52) + 22);
    const qtyFits = priceWidth + qtyWidth + 12 <= cardWidth - 24;

    const sizeBaseline =
      textTop +
      SPACING.nameOffset +
      (card.nameLines.length - 1) * SPACING.nameLineStep +
      SPACING.nameSizeGap;
    const colorBaseline =
      sizeBaseline +
      (card.sizeLines.length - 1) * SPACING.sizeLineStep +
      SPACING.sizeColorGap;
    const dotRadius = 10;
    const dotCenterX = x + 14 + dotRadius;
    const dotCenterY = colorBaseline - 6;
    const pillTop = y + cardHeight - SPACING.pillHeight - SPACING.bottomPad;
    const pillBaseline = pillTop + SPACING.pillHeight / 2 + 6;

    cards.push(`
      <g filter="url(#folheto-shadow)">
        <rect x="${x}" y="${y}" width="${cardWidth}" height="${cardHeight}" rx="18" fill="${PALETTE.card}" stroke="${PALETTE.border}" stroke-width="1.2"/>

        ${
          card.thumbnail
            ? `<image href="${card.thumbnail}" x="${x + inset}" y="${y + inset}" width="${imageWidth}" height="${imageHeight}" clip-path="url(#${clipId})"/>`
            : `<rect x="${x + inset}" y="${y + inset}" width="${imageWidth}" height="${imageHeight}" rx="16" fill="url(#${card.gradientId})"/>`
        }
      </g>

      ${card.nameLines
        .map(
          (line, lineIndex) =>
            `<text x="${x + 14}" y="${textTop + SPACING.nameOffset + lineIndex * SPACING.nameLineStep}" font-family="${SERIF}" font-size="${nameSize}" font-weight="700" fill="${PALETTE.foreground}">${escapeXml(line)}</text>`,
        )
        .join("")}

      ${card.sizeLines
        .map(
          (line, lineIndex) =>
            `<text x="${x + 14}" y="${sizeBaseline + lineIndex * SPACING.sizeLineStep}" font-family="${SANS}" font-size="${sizeMetaSize}" font-weight="700" fill="${PALETTE.foreground}">${escapeXml(line)}</text>`,
        )
        .join("")}

      <circle cx="${dotCenterX}" cy="${dotCenterY}" r="${dotRadius + 2}" fill="none" stroke="${PALETTE.border}" stroke-width="1.2"/>
      <circle cx="${dotCenterX}" cy="${dotCenterY}" r="${dotRadius}" fill="url(#${card.gradientId})" stroke="${PALETTE.background}" stroke-width="2"/>
      <text x="${x + 14 + dotRadius * 2 + 10}" y="${colorBaseline}" font-family="${SANS}" font-size="${colorMetaSize}" fill="${PALETTE.muted}">${escapeXml(card.colorText)}</text>

      <rect x="${x + 12}" y="${pillTop}" width="${priceWidth}" height="${SPACING.pillHeight}" rx="14" fill="${PALETTE.primaryDeep}"/>
      <text x="${x + 12 + priceWidth / 2}" y="${pillBaseline}" text-anchor="middle" font-family="${SERIF}" font-size="${priceSize}" font-weight="700" fill="#ffffff">${escapeXml(card.price)}</text>

      ${
        qtyFits
          ? `<rect x="${x + cardWidth - 12 - qtyWidth}" y="${pillTop}" width="${qtyWidth}" height="${SPACING.pillHeight}" rx="14" fill="${PALETTE.secondary}"/>
      <text x="${x + cardWidth - 12 - qtyWidth / 2}" y="${pillBaseline}" text-anchor="middle" font-family="${SANS}" font-size="${qtySize}" font-weight="700" fill="#ffffff">${escapeXml(qtyText)}</text>`
          : `<text x="${x + cardWidth - 14}" y="${pillBaseline}" text-anchor="end" font-family="${SANS}" font-size="16" font-weight="700" fill="${PALETTE.secondary}">${escapeXml(qtyText)}</text>`
      }
    `);
  }

  const badge = `${meta.badgeCount} ${meta.badgeCount > 1 ? "peças" : "peça"}`;
  const badgeWidth = Math.round(badge.length * 9 + 44);
  const pageLabel =
    meta.pages > 1 ? `Página ${meta.page + 1} de ${meta.pages}` : "";
  const title = meta.page === 0 ? "Peças prontas" : "Mais peças prontas";

  const footerText = `Chame no WhatsApp ${WHATSAPP_NUMBER}`;
  const footerWidth = Math.round(footerText.length * 9.4 + 44);
  const footerTop = HEADER_HEIGHT + gridHeight + 22;

  // Última página com menos de 6 peças: o espaço que sobra abaixo do grid
  // lembra que também faz sob encomenda, em vez de ficar vazio.
  const spareCenter =
    gridTop +
    usedGridHeight +
    Math.floor((footerTop - 22 - gridTop - usedGridHeight) / 2);
  const spareNote =
    rows < fullRows
      ? `<text x="${WIDTH / 2}" y="${spareCenter}" text-anchor="middle" font-family="${SERIF}" font-size="28" font-weight="700" fill="${PALETTE.primaryDeep}">Faço sob encomenda</text>`
      : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * DETAIL_SCALE}" height="${height * DETAIL_SCALE}" viewBox="0 0 ${WIDTH} ${height}">
  <defs>${defs.join("")}</defs>

  <rect width="${WIDTH}" height="${height}" fill="${PALETTE.background}"/>
  <circle cx="150" cy="110" r="150" fill="#f5e1c8" opacity="0.5"/>
  <circle cx="${WIDTH - 110}" cy="${height - 120}" r="170" fill="${PALETTE.secondary}" opacity="0.12"/>
  <circle cx="${WIDTH - 60}" cy="80" r="80" fill="${PALETTE.primary}" opacity="0.1"/>

  <circle cx="${PAD + 40}" cy="74" r="40" fill="${PALETTE.card}"/>
  ${
    logo
      ? `<image href="${logo}" x="${PAD}" y="34" width="80" height="80" clip-path="url(#folheto-logo)"/>`
      : `<circle cx="${PAD + 40}" cy="74" r="40" fill="${PALETTE.primary}"/>`
  }

  <text x="${PAD + 96}" y="74" font-family="${SERIF}" font-size="34" font-weight="700" fill="${PALETTE.foreground}">${escapeXml(BRAND)}</text>
  <text x="${PAD + 96}" y="100" font-family="${SANS}" font-size="14" fill="${PALETTE.muted}">${escapeXml(SLOGAN)}</text>

  <rect x="${WIDTH - PAD - badgeWidth}" y="52" width="${badgeWidth}" height="44" rx="22" fill="${PALETTE.primaryDeep}"/>
  <text x="${WIDTH - PAD - badgeWidth / 2}" y="80" text-anchor="middle" font-family="${SANS}" font-size="17" font-weight="700" fill="#ffffff">${escapeXml(badge)}</text>
  ${
    pageLabel
      ? `<text x="${WIDTH - PAD}" y="116" text-anchor="end" font-family="${SANS}" font-size="14" fill="${PALETTE.muted}">${escapeXml(pageLabel)}</text>`
      : ""
  }

  <path d="${wavyLine(PAD, WIDTH - PAD, 132)}" fill="none" stroke="${PALETTE.primary}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="13 7" opacity="0.55"/>

  <text x="${WIDTH / 2}" y="192" text-anchor="middle" font-family="${SERIF}" font-size="44" font-weight="700" fill="${PALETTE.foreground}">${escapeXml(title)}</text>

  ${cards.join("")}

  ${spareNote}

  <path d="${wavyLine(PAD, WIDTH - PAD, footerTop)}" fill="none" stroke="${PALETTE.primary}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="13 7" opacity="0.55"/>

  <rect x="${WIDTH / 2 - footerWidth / 2}" y="${footerTop + 16}" width="${footerWidth}" height="52" rx="26" fill="${PALETTE.primaryDeep}"/>
  <text x="${WIDTH / 2}" y="${footerTop + 49}" text-anchor="middle" font-family="${SANS}" font-size="19" font-weight="700" fill="#ffffff">${escapeXml(footerText)}</text>
</svg>`;
}

// Card avulso: o mesmo card do folheto, escalado para ocupar uma página
// inteira (1080 px de largura) sem painel branco — só margem folgada ao redor,
// para a peça não parecer imensa.
const CARD_MARGIN = 60;
const CARD_SCALE = (WIDTH - CARD_MARGIN * 2) / 496; // 496 = largura do card de referência; define o corpo do texto da página

function scale(value: number): number {
  return Math.round(value * CARD_SCALE);
}

export async function buildCardSvg(item: ReadyProduct): Promise<string> {
  const cardWidth = WIDTH - CARD_MARGIN * 2;
  const inset = scale(10);
  const innerImageWidth = cardWidth - inset * 2;

  const spacing = {
    imageGap: scale(24),
    nameOffset: scale(24),
    nameLineStep: scale(22),
    nameSizeGap: scale(26),
    sizeLineStep: scale(22),
    sizeColorGap: scale(24),
    colorPillGap: scale(16),
    pillHeight: scale(32),
    bottomPad: scale(12),
  };

  const nameSize = scale(22);
  const sizeMetaSize = scale(17);
  const colorMetaSize = scale(15);
  const priceSize = scale(24);
  const qtySize = scale(17);
  const dotRadius = scale(11);

  const nameLines = wrapText(
    item.name,
    Math.floor((cardWidth - scale(28)) / (nameSize * 0.55)),
    2,
  );
  const sizeLines = wrapSizeText(
    item.readySize,
    Math.floor((cardWidth - scale(28)) / (sizeMetaSize * 0.55)),
  );

  const textStrip =
    spacing.nameOffset +
    (nameLines.length - 1) * spacing.nameLineStep +
    spacing.nameSizeGap +
    (sizeLines.length - 1) * spacing.sizeLineStep +
    spacing.sizeColorGap +
    spacing.colorPillGap +
    spacing.pillHeight +
    spacing.bottomPad;

  const innerImageHeight = Math.round(innerImageWidth * IMAGE_RATIO);
  const cardHeight = innerImageHeight + spacing.imageGap + textStrip;
  const totalHeight = cardHeight + CARD_MARGIN * 2;

  const colorHex = getColorHex(item.readyColor);
  const gradientId = "card-grad";
  const clipId = "card-clip";
  const image = item.images[item.readyColor]?.[0]?.url;
  const thumbnail = image
    ? await loadThumbnail(
        image,
        innerImageWidth * DETAIL_SCALE,
        innerImageHeight * DETAIL_SCALE,
      )
    : null;

  const price = formatPrice(item.readyPrice) + "/un";
  const priceWidth = Math.round(price.length * (priceSize * 0.55) + scale(26));
  const qtyLabel = item.readyQuantity > 1 ? "disponíveis" : "disponível";
  const qtyText = `${item.readyQuantity} ${qtyLabel}`;
  const qtyWidth = Math.round(qtyText.length * (qtySize * 0.5) + scale(24));
  const qtyFits = priceWidth + qtyWidth + scale(12) <= cardWidth - scale(24);

  const x = CARD_MARGIN;
  const y = CARD_MARGIN;
  const textTop = y + innerImageHeight + spacing.imageGap;
  const sizeBaseline =
    textTop +
    spacing.nameOffset +
    (nameLines.length - 1) * spacing.nameLineStep +
    spacing.nameSizeGap;
  const colorBaseline =
    sizeBaseline +
    (sizeLines.length - 1) * spacing.sizeLineStep +
    spacing.sizeColorGap;
  const dotCenterX = x + scale(14) + dotRadius;
  const dotCenterY = colorBaseline - scale(6);
  const pillTop = y + cardHeight - spacing.pillHeight - spacing.bottomPad;
  const pillBaseline = pillTop + spacing.pillHeight / 2 + scale(5);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * DETAIL_SCALE}" height="${totalHeight * DETAIL_SCALE}" viewBox="0 0 ${WIDTH} ${totalHeight}">
  <defs>
    ${gradientDef(gradientId, colorHex)}
    <clipPath id="${clipId}"><rect x="${x + inset}" y="${y + inset}" width="${innerImageWidth}" height="${innerImageHeight}" rx="${scale(16)}"/></clipPath>
  </defs>

  <rect width="${WIDTH}" height="${totalHeight}" fill="${PALETTE.background}"/>
  <circle cx="${WIDTH - 90}" cy="${totalHeight - 90}" r="150" fill="${PALETTE.secondary}" opacity="0.12"/>
  <circle cx="90" cy="90" r="120" fill="${PALETTE.primary}" opacity="0.1"/>

  ${
    thumbnail
      ? `<image href="${thumbnail}" x="${x + inset}" y="${y + inset}" width="${innerImageWidth}" height="${innerImageHeight}" clip-path="url(#${clipId})"/>`
      : `<rect x="${x + inset}" y="${y + inset}" width="${innerImageWidth}" height="${innerImageHeight}" rx="${scale(16)}" fill="url(#${gradientId})"/>`
  }

  ${nameLines
    .map(
      (line, lineIndex) =>
        `<text x="${x + scale(14)}" y="${textTop + spacing.nameOffset + lineIndex * spacing.nameLineStep}" font-family="${SERIF}" font-size="${nameSize}" font-weight="600" fill="${PALETTE.foreground}">${escapeXml(line)}</text>`,
    )
    .join("")}

  ${sizeLines
    .map(
      (line, lineIndex) =>
        `<text x="${x + scale(14)}" y="${sizeBaseline + lineIndex * spacing.sizeLineStep}" font-family="${SANS}" font-size="${sizeMetaSize}" font-weight="600" fill="${PALETTE.foreground}">${escapeXml(line)}</text>`,
    )
    .join("")}

  <circle cx="${dotCenterX}" cy="${dotCenterY}" r="${dotRadius + scale(2)}" fill="none" stroke="${PALETTE.border}" stroke-width="1.2"/>
  <circle cx="${dotCenterX}" cy="${dotCenterY}" r="${dotRadius}" fill="url(#${gradientId})" stroke="${PALETTE.background}" stroke-width="2"/>
  <text x="${x + scale(14) + dotRadius * 2 + scale(10)}" y="${colorBaseline}" font-family="${SANS}" font-size="${colorMetaSize}" fill="${PALETTE.muted}">${escapeXml(formatColor(item.readyColor))}</text>

  <rect x="${x + scale(12)}" y="${pillTop}" width="${priceWidth}" height="${spacing.pillHeight}" rx="${scale(12)}" fill="${PALETTE.primaryDeep}"/>
  <text x="${x + scale(12) + priceWidth / 2}" y="${pillBaseline}" text-anchor="middle" font-family="${SERIF}" font-size="${priceSize}" font-weight="700" fill="#ffffff">${escapeXml(price)}</text>

  ${
    qtyFits
      ? `<rect x="${x + cardWidth - scale(12) - qtyWidth}" y="${pillTop}" width="${qtyWidth}" height="${spacing.pillHeight}" rx="${scale(12)}" fill="${PALETTE.secondary}"/>
  <text x="${x + cardWidth - scale(12) - qtyWidth / 2}" y="${pillBaseline}" text-anchor="middle" font-family="${SANS}" font-size="${qtySize}" font-weight="600" fill="#ffffff">${escapeXml(qtyText)}</text>`
      : `<text x="${x + cardWidth - scale(14)}" y="${pillBaseline}" text-anchor="end" font-family="${SANS}" font-size="${scale(14)}" font-weight="600" fill="${PALETTE.secondary}">${escapeXml(qtyText)}</text>`
  }
</svg>`;
}

// Página "Sob encomenda": o mostruário da galeria — todas as peças do site, com
// no máximo 3 cores de cada modelo, no mesmo formato da página /gallery: grade
// de fotos 2:3, o nome da peça debaixo, a cor e "a partir de R$". Paginada para
// a resposta da API continuar pequena (a Vercel corta acima de ~4,5 MB).
export async function buildShowcaseSvg(page: number): Promise<string> {
  const gallery = getShowcaseItems();
  const pages = countShowcasePages();
  const safePage = Math.min(Math.max(page, 0), pages - 1);

  const items = gallery.slice(
    safePage * SHOWCASE_PAGE_SIZE,
    (safePage + 1) * SHOWCASE_PAGE_SIZE,
  );

  if (items.length === 0) {
    return "";
  }

  const logo = await loadThumbnail(
    "/logo.webp",
    80 * DETAIL_SCALE,
    80 * DETAIL_SCALE,
  );

  const usable = WIDTH - PAD * 2;
  const colWidth = Math.floor(
    (usable - ROW_GAP * (SHOWCASE_COLUMNS - 1)) / SHOWCASE_COLUMNS,
  );
  const photoHeight = Math.round(colWidth * IMAGE_RATIO);

  // Corpo grande também aqui: nome e preço precisam ser lidos no celular.
  const nameSize = 22;
  const priceSize = 19;
  const nameMaxChars = Math.floor((colWidth - 12) / (nameSize * 0.55));

  // 12 peças viram 4 + 4 + 4; quando sobra, a linha incompleta fica centralizada,
  // como na grade da galeria.
  const rows: number[] = [];
  let left = items.length;

  while (left > 0) {
    const size = Math.min(SHOWCASE_COLUMNS, left);
    rows.push(size);
    left -= size;
  }

  const captions = items.map((item) => {
    const prices = (getProductByName(item.productName)?.sizes ?? [])
      .map((size) => Number(size.price))
      .filter((price) => Number.isFinite(price));

    const cheapest = prices.length > 0 ? Math.min(...prices) : 0;

    return {
      nameLines: wrapText(item.productName, nameMaxChars, 2),
      price: cheapest > 0 ? `a partir de ${formatPrice(cheapest)}` : "",
    };
  });

  const rowStart = (row: number): number =>
    rows.slice(0, row).reduce((total, size) => total + size, 0);

  // Todas as linhas têm a mesma altura (nome em até duas linhas + preço), então
  // cada página do mostruário sai do mesmo tamanho, seja qual for o número de
  // peças.
  const rowHeight =
    photoHeight +
    SHOWCASE_SPACING.textGap +
    2 * SHOWCASE_SPACING.nameLineStep +
    SHOWCASE_SPACING.namePriceGap +
    SHOWCASE_SPACING.priceLine +
    SHOWCASE_SPACING.bottomPad;

  const photos = await Promise.all(
    items.map((item) =>
      loadThumbnail(
        item.images[0]?.url ?? "",
        colWidth * DETAIL_SCALE,
        photoHeight * DETAIL_SCALE,
      ),
    ),
  );

  // Todas as páginas do mostruário têm o mesmo tamanho: a grade sempre reserva
  // 3 linhas, então a última página (com menos peças) sobra respiro em vez de
  // virar uma página curta. Na última página esse respiro recebe o passo a
  // passo de como encomendar.
  const isLastPage = safePage === pages - 1;
  const stepsHeight = isLastPage ? 160 : 0;
  const gridTopBase = 240;
  const fullRows = Math.max(rows.length, SHOWCASE_PAGE_SIZE / SHOWCASE_COLUMNS);
  const gridHeight = rows.length * rowHeight + BAND_GAP * (rows.length - 1);
  const height =
    gridTopBase +
    fullRows * rowHeight +
    (fullRows - 1) * BAND_GAP +
    stepsHeight +
    22 +
    46 +
    26;
  const footerTop = height - 72;
  const gridTop =
    gridTopBase +
    Math.floor((footerTop - 22 - stepsHeight - gridTopBase - gridHeight) / 2);

  const title = safePage === 0 ? "Sob encomenda" : "Mais peças do mostruário";
  const footerText = `Chame no WhatsApp ${WHATSAPP_NUMBER}`;
  const footerWidth = Math.round(footerText.length * 9.4 + 44);

  // Página com grade incompleta (a última, normalmente): o espaço que sobra
  // entre as fotos e o rodapé vira um passo a passo de como encomendar.
  const steps = [
    "1. Escolha a peça e a cor",
    "2. Escolha o tamanho",
    "3. Me chame no WhatsApp",
  ];
  const stepsTop =
    gridTop +
    gridHeight +
    Math.floor((footerTop - gridTop - gridHeight - 20) / 2) -
    20;
  const stepsBlock =
    isLastPage
      ? `<text x="${WIDTH / 2}" y="${stepsTop}" text-anchor="middle" font-family="${SERIF}" font-size="26" font-weight="700" fill="${PALETTE.primaryDeep}">Como encomendar</text>
  ${steps
    .map(
      (step, i) =>
        `<text x="${WIDTH / 2}" y="${stepsTop + 26 + i * 24}" text-anchor="middle" font-family="${SANS}" font-size="18" font-weight="600" fill="${PALETTE.foreground}">${escapeXml(step)}</text>`,
    )
    .join("\n  ")}`
      : "";

  const defs: string[] = [
    `<clipPath id="showcase-logo"><circle cx="${PAD + 40}" cy="74" r="40"/></clipPath>`,
    `<filter id="showcase-shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#3d2b1f" flood-opacity="0.14"/></filter>`,
  ];

  items.forEach((item, index) => {
    defs.push(
      gradientDef(
        `showcase-grad-${index}`,
        getColorHex(item.color.split("-")[0] ?? ""),
      ),
    );
  });

  const drawn: string[] = [];

  rows.forEach((size, row) => {
    const start = rowStart(row);
    const bandTop = gridTop + row * (rowHeight + BAND_GAP);
    const startX = (WIDTH - (size * colWidth + ROW_GAP * (size - 1))) / 2;

    for (let column = 0; column < size; column += 1) {
      const index = start + column;
      const caption = captions[index];
      const x = startX + column * (colWidth + ROW_GAP);
      const y = bandTop;
      const photo = photos[index];

      defs.push(
        `<clipPath id="showcase-clip-${index}"><rect x="${x}" y="${y}" width="${colWidth}" height="${photoHeight}" rx="14"/></clipPath>`,
      );

      const nameTop = y + photoHeight + SHOWCASE_SPACING.textGap;
      const priceBaseline =
        nameTop +
        (caption.nameLines.length - 1) * SHOWCASE_SPACING.nameLineStep +
        SHOWCASE_SPACING.namePriceGap;

      drawn.push(`
  <g filter="url(#showcase-shadow)">
    ${
      photo
        ? ""
        : `<rect x="${x}" y="${y}" width="${colWidth}" height="${photoHeight}" rx="14" fill="url(#showcase-grad-${index})"/>`
    }
    ${
      photo
        ? `<image href="${photo}" x="${x}" y="${y}" width="${colWidth}" height="${photoHeight}" clip-path="url(#showcase-clip-${index})"/>`
        : ""
    }
    <rect x="${x}" y="${y}" width="${colWidth}" height="${photoHeight}" rx="14" fill="none" stroke="${PALETTE.border}" stroke-width="1.2"/>
  </g>
  ${caption.nameLines
    .map(
      (line, lineIndex) =>
        `<text x="${x}" y="${nameTop + lineIndex * SHOWCASE_SPACING.nameLineStep}" font-family="${SERIF}" font-size="${nameSize}" font-weight="700" fill="${PALETTE.foreground}">${escapeXml(line)}</text>`,
    )
    .join("")}
  ${
    caption.price
      ? `<text x="${x}" y="${priceBaseline}" font-family="${SANS}" font-size="${priceSize}" font-weight="700" fill="${PALETTE.primaryDeep}">${escapeXml(caption.price)}</text>`
      : ""
  }`);
    }
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * DETAIL_SCALE}" height="${height * DETAIL_SCALE}" viewBox="0 0 ${WIDTH} ${height}">
  <defs>${defs.join("")}</defs>

  <rect width="${WIDTH}" height="${height}" fill="${PALETTE.background}"/>
  <circle cx="150" cy="110" r="150" fill="#f5e1c8" opacity="0.5"/>
  <circle cx="${WIDTH - 110}" cy="${height - 120}" r="170" fill="${PALETTE.secondary}" opacity="0.12"/>
  <circle cx="${WIDTH - 60}" cy="80" r="80" fill="${PALETTE.primary}" opacity="0.1"/>

  <circle cx="${PAD + 40}" cy="74" r="40" fill="${PALETTE.card}"/>
  ${
    logo
      ? `<image href="${logo}" x="${PAD}" y="34" width="80" height="80" clip-path="url(#showcase-logo)"/>`
      : `<circle cx="${PAD + 40}" cy="74" r="40" fill="${PALETTE.primary}"/>`
  }

  <text x="${PAD + 96}" y="74" font-family="${SERIF}" font-size="34" font-weight="700" fill="${PALETTE.foreground}">${escapeXml(BRAND)}</text>
  <text x="${PAD + 96}" y="100" font-family="${SANS}" font-size="14" fill="${PALETTE.muted}">${escapeXml(SLOGAN)}</text>

  ${
    pages > 1
      ? `<text x="${WIDTH - PAD}" y="78" text-anchor="end" font-family="${SANS}" font-size="16" font-weight="700" fill="${PALETTE.muted}">Página ${safePage + 1} de ${pages}</text>`
      : ""
  }

  <path d="${wavyLine(PAD, WIDTH - PAD, 132)}" fill="none" stroke="${PALETTE.primary}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="13 7" opacity="0.55"/>

  <text x="${WIDTH / 2}" y="196" text-anchor="middle" font-family="${SERIF}" font-size="44" font-weight="700" fill="${PALETTE.foreground}">${escapeXml(title)}</text>

  ${drawn.join("")}

  ${stepsBlock}

  <path d="${wavyLine(PAD, WIDTH - PAD, footerTop)}" fill="none" stroke="${PALETTE.primary}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="13 7" opacity="0.55"/>

  <rect x="${WIDTH / 2 - footerWidth / 2}" y="${footerTop + 16}" width="${footerWidth}" height="52" rx="26" fill="${PALETTE.primaryDeep}"/>
  <text x="${WIDTH / 2}" y="${footerTop + 49}" text-anchor="middle" font-family="${SANS}" font-size="19" font-weight="700" fill="#ffffff">${escapeXml(footerText)}</text>
</svg>`;
}
// Última página do PDF: "Entre em contato" com os quatro QR (WhatsApp,
// Instagram, site e Pix) e o dado de cada canal escrito abaixo. Página mais
// alta que o card, e QR grande: o pouco padding que resta é só respiro.
const CONTACT_HEIGHT = 1500;
const CONTACT_CARD_WIDTH = 494;
const CONTACT_CARD_HEIGHT = 552;
const CONTACT_GAP = 22;
const CONTACT_QR = 430;
const CONTACT_TOP = 250;

const QR_FILES = {
  whatsapp: "/qr-codes/qr-wpp.jpg",
  instagram: "/qr-codes/qr-ig.jpg",
  site: "/qr-codes/qr-site.jpg",
  pix: "/qr-codes/qr-pix.jpg",
};

export async function buildContactSvg(): Promise<string> {
  const logo = await loadThumbnail(
    "/logo.webp",
    80 * DETAIL_SCALE,
    80 * DETAIL_SCALE,
  );

  const channels = [
    {
      label: "WhatsApp",
      value: WHATSAPP_NUMBER,
      note: "Peça sua peça pronta",
      qr: await loadAsset(QR_FILES.whatsapp),
    },
    {
      label: "Instagram",
      value: "@florisse_croche",
      note: "Veja os detalhes em vídeo",
      qr: await loadAsset(QR_FILES.instagram),
    },
    {
      label: "Site",
      value: "florisse.vercel.app",
      note: "Compre online",
      qr: await loadAsset(QR_FILES.site),
    },
    {
      label: "Pix",
      value: PIX_KEY,
      note: `${PIX_NAME}`,
      qr: await loadAsset(QR_FILES.pix),
    },
  ];

  // Ângulos pequenos: o polaróide "colado" na página, mas o QR continua
  // escaneável (menos de 2 graus de inclinação).
  const CONTACT_ANGLE = [-1.4, 1.1, -0.9, 1.6];

  const cards = channels.map((channel, index) => {
    const x = PAD + (index % 2) * (CONTACT_CARD_WIDTH + CONTACT_GAP);
    const y =
      CONTACT_TOP + Math.floor(index / 2) * (CONTACT_CARD_HEIGHT + CONTACT_GAP);

    return {
      channel,
      x,
      y,
      centerX: x + CONTACT_CARD_WIDTH / 2,
      centerY: y + CONTACT_CARD_HEIGHT / 2,
      angle: CONTACT_ANGLE[index],
      qrX: x + (CONTACT_CARD_WIDTH - CONTACT_QR) / 2,
      qrY: y + 46,
      clipId: `contact-qr-${index}`,
    };
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * DETAIL_SCALE}" height="${CONTACT_HEIGHT * DETAIL_SCALE}" viewBox="0 0 ${WIDTH} ${CONTACT_HEIGHT}">
  <defs>
    <clipPath id="contact-logo"><circle cx="${PAD + 40}" cy="74" r="40"/></clipPath>
    <filter id="contact-shadow" x="-25%" y="-25%" width="150%" height="150%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#3d2b1f" flood-opacity="0.15"/></filter>
    ${cards
      .map(
        (card) =>
          `<clipPath id="${card.clipId}"><rect x="${card.qrX}" y="${card.qrY}" width="${CONTACT_QR}" height="${CONTACT_QR}" rx="8"/></clipPath>`,
      )
      .join("")}
  </defs>

  <rect width="${WIDTH}" height="${CONTACT_HEIGHT}" fill="${PALETTE.background}"/>
  <circle cx="150" cy="110" r="150" fill="#f5e1c8" opacity="0.5"/>
  <circle cx="${WIDTH - 110}" cy="${CONTACT_HEIGHT - 120}" r="170" fill="${PALETTE.secondary}" opacity="0.12"/>
  <circle cx="${WIDTH - 60}" cy="80" r="80" fill="${PALETTE.primary}" opacity="0.1"/>

  <circle cx="${PAD + 40}" cy="74" r="40" fill="${PALETTE.card}"/>
  ${
    logo
      ? `<image href="${logo}" x="${PAD}" y="34" width="80" height="80" clip-path="url(#contact-logo)"/>`
      : `<circle cx="${PAD + 40}" cy="74" r="40" fill="${PALETTE.primary}"/>`
  }

  <text x="${PAD + 96}" y="74" font-family="${SERIF}" font-size="34" font-weight="600" fill="${PALETTE.foreground}">${escapeXml(BRAND)}</text>
  <text x="${PAD + 96}" y="100" font-family="${SANS}" font-size="14" fill="${PALETTE.muted}">${escapeXml(SLOGAN)}</text>

  <path d="${wavyLine(PAD, WIDTH - PAD, 132)}" fill="none" stroke="${PALETTE.primary}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="13 7" opacity="0.55"/>

  <text x="${WIDTH / 2}" y="186" text-anchor="middle" font-family="${SERIF}" font-size="40" font-weight="600" fill="${PALETTE.foreground}">Entre em contato</text>

  ${cards
    .map(
      (card) => `
  <g transform="rotate(${card.angle}, ${card.centerX}, ${card.centerY})" filter="url(#contact-shadow)">
    <rect x="${card.x}" y="${card.y}" width="${CONTACT_CARD_WIDTH}" height="${CONTACT_CARD_HEIGHT}" rx="18" fill="${PALETTE.card}" stroke="${PALETTE.border}" stroke-width="1.2"/>
    <text x="${card.centerX}" y="${card.y + 34}" text-anchor="middle" font-family="${SANS}" font-size="26" font-weight="600" letter-spacing="1.2" fill="${PALETTE.muted}">${escapeXml(card.channel.label)}</text>
    ${
      card.channel.qr
        ? `<image href="${card.channel.qr}" x="${card.qrX}" y="${card.qrY}" width="${CONTACT_QR}" height="${CONTACT_QR}" clip-path="url(#${card.clipId})"/>`
        : `<rect x="${card.qrX}" y="${card.qrY}" width="${CONTACT_QR}" height="${CONTACT_QR}" rx="8" fill="#ffffff" stroke="${PALETTE.border}" stroke-width="1.2"/>`
    }
    <text x="${card.centerX}" y="${card.y + 510}" text-anchor="middle" font-family="${SERIF}" font-size="24" font-weight="600" fill="${PALETTE.foreground}">${escapeXml(card.channel.value)}</text>
    <text x="${card.centerX}" y="${card.y + 536}" text-anchor="middle" font-family="${SANS}" font-size="15" fill="${PALETTE.muted}">${escapeXml(card.channel.note)}</text>
  </g>`,
    )
    .join("")}

  <path d="${wavyLine(PAD, WIDTH - PAD, 1412)}" fill="none" stroke="${PALETTE.primary}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="13 7" opacity="0.55"/>
  <text x="${WIDTH / 2}" y="1448" text-anchor="middle" font-family="${SANS}" font-size="15" fill="${PALETTE.muted}">${escapeXml(`${CITY} · ${SLOGAN}`)}</text>
</svg>`;
}
