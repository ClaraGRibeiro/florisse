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
const PAD = 36;
const GAP = 16;
const HEADER_HEIGHT = 150;
const FOOTER_HEIGHT = 92;

// Proporção das fotos do folheto: 4:5 (retrato suave, entre quadrado e 5:7).
const IMAGE_RATIO = 5 / 4;

const PALETTE = {
  background: "#f7efe4",
  card: "#fbf6ee",
  foreground: "#3d2b1f",
  muted: "#8a7560",
  primary: "#c2643b",
  secondary: "#7a8c5c",
  border: "rgba(61, 43, 31, 0.14)",
};

// Respiro entre cards do mostruário "Sob encomenda" (colunas e linhas).
const ROW_GAP = 20;
const BAND_GAP = 24;

// Respiração dentro do bloco de texto de cada card do folheto
// (foto → nome → tamanho → cor → bolhas de preço).
const SPACING = {
  imageGap: 24,
  nameOffset: 24,
  nameLineStep: 22,
  nameSizeGap: 26,
  sizeLineStep: 22,
  sizeColorGap: 24,
  colorPillGap: 16,
  pillHeight: 32,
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
  const columns = items.length <= 2 ? 2 : 3;
  const cardWidth = Math.floor(
    (WIDTH - PAD * 2 - GAP * (columns - 1)) / columns,
  );
  const innerImageWidth = cardWidth - 20;
  const innerImageHeight = Math.round(innerImageWidth * IMAGE_RATIO);

  const nameSize = columns === 3 ? 19 : 22;
  const nameChars = Math.floor((cardWidth - 28) / (nameSize * 0.55));
  const sizeMetaSize = columns === 3 ? 15 : 17;
  const colorMetaSize = columns === 3 ? 13 : 15;
  const priceSize = columns === 3 ? 20 : 24;

  const defs: string[] = [
    `<clipPath id="folheto-logo"><circle cx="${PAD + 40}" cy="74" r="40"/></clipPath>`,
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
            innerImageWidth * DETAIL_SCALE,
            innerImageHeight * DETAIL_SCALE,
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
        nameLines: wrapText(item.name, nameChars, 2),
        sizeLines,
        colorText,
        price: formatPrice(item.readyPrice),
      };
    }),
  );

  const logo = await loadThumbnail(
    "/logo.webp",
    80 * DETAIL_SCALE,
    80 * DETAIL_SCALE,
  );

  const rows = Math.max(1, Math.ceil(prepared.length / columns));

  const rowHeights: number[] = [];

  for (let row = 0; row < rows; row++) {
    const slice = prepared.slice(row * columns, (row + 1) * columns);
    const longestName = Math.max(...slice.map((card) => card.nameLines.length));
    const longestSize = Math.max(...slice.map((card) => card.sizeLines.length));

    const textStrip =
      SPACING.nameOffset +
      (longestName - 1) * SPACING.nameLineStep +
      SPACING.nameSizeGap +
      (longestSize - 1) * SPACING.sizeLineStep +
      SPACING.sizeColorGap +
      SPACING.colorPillGap +
      SPACING.pillHeight +
      SPACING.bottomPad;

    rowHeights.push(innerImageHeight + SPACING.imageGap + textStrip);
  }

  const gridHeight =
    rowHeights.reduce((total, height) => total + height, 0) + GAP * (rows - 1);
  const height = HEADER_HEIGHT + gridHeight + FOOTER_HEIGHT;

  const rowTops: number[] = [];

  for (let row = 0; row < rows; row++) {
    rowTops.push(
      HEADER_HEIGHT +
        rowHeights.slice(0, row).reduce((total, height) => total + height, 0) +
        GAP * row,
    );
  }

  const cards: string[] = [];

  for (const [index, card] of prepared.entries()) {
    const row = Math.floor(index / columns);
    const column = index % columns;
    const x = PAD + column * (cardWidth + GAP);
    const y = rowTops[row];
    const cardHeight = rowHeights[row];
    const clipId = `folheto-clip-${index}`;

    defs.push(
      `<clipPath id="${clipId}"><rect x="${x + 10}" y="${y + 10}" width="${innerImageWidth}" height="${innerImageHeight}" rx="16"/></clipPath>`,
    );

    const textTop = y + innerImageHeight + SPACING.imageGap;
    const priceWidth = Math.round(card.price.length * (priceSize * 0.55) + 26);
    const qtyLabel = card.item.readyQuantity > 1 ? "disponíveis" : "disponível";
    const qtyText = `${card.item.readyQuantity} ${qtyLabel}`;
    const qtySize = columns === 3 ? 15 : 17;
    const qtyWidth = Math.round(qtyText.length * 8 + 24);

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
    const dotRadius = columns === 3 ? 9 : 11;
    const dotCenterX = x + 14 + dotRadius;
    const dotCenterY = colorBaseline - 6;
    const pillTop = y + cardHeight - SPACING.pillHeight - SPACING.bottomPad;
    const pillBaseline = pillTop + SPACING.pillHeight / 2 + 5;

    cards.push(`
      <rect x="${x}" y="${y}" width="${cardWidth}" height="${cardHeight}" rx="18" fill="${PALETTE.card}" stroke="${PALETTE.border}" stroke-width="1.2"/>

      ${
        card.thumbnail
          ? `<image href="${card.thumbnail}" x="${x + 10}" y="${y + 10}" width="${innerImageWidth}" height="${innerImageHeight}" clip-path="url(#${clipId})"/>`
          : `<rect x="${x + 10}" y="${y + 10}" width="${innerImageWidth}" height="${innerImageHeight}" rx="16" fill="url(#${card.gradientId})"/>`
      }

      ${card.nameLines
        .map(
          (line, lineIndex) =>
            `<text x="${x + 14}" y="${textTop + SPACING.nameOffset + lineIndex * SPACING.nameLineStep}" font-family="${SERIF}" font-size="${nameSize}" font-weight="600" fill="${PALETTE.foreground}">${escapeXml(line)}</text>`,
        )
        .join("")}

      ${card.sizeLines
        .map(
          (line, lineIndex) =>
            `<text x="${x + 14}" y="${sizeBaseline + lineIndex * SPACING.sizeLineStep}" font-family="${SANS}" font-size="${sizeMetaSize}" font-weight="600" fill="${PALETTE.foreground}">${escapeXml(line)}</text>`,
        )
        .join("")}

      <circle cx="${dotCenterX}" cy="${dotCenterY}" r="${dotRadius + 2}" fill="none" stroke="${PALETTE.border}" stroke-width="1.2"/>
      <circle cx="${dotCenterX}" cy="${dotCenterY}" r="${dotRadius}" fill="url(#${card.gradientId})" stroke="${PALETTE.background}" stroke-width="2"/>
      <text x="${x + 14 + dotRadius * 2 + 10}" y="${colorBaseline}" font-family="${SANS}" font-size="${colorMetaSize}" fill="${PALETTE.muted}">${escapeXml(card.colorText)}</text>

      <rect x="${x + 12}" y="${pillTop}" width="${priceWidth}" height="${SPACING.pillHeight}" rx="12" fill="${PALETTE.primary}"/>
      <text x="${x + 12 + priceWidth / 2}" y="${pillBaseline}" text-anchor="middle" font-family="${SERIF}" font-size="${priceSize}" font-weight="600" fill="#ffffff">${escapeXml(card.price)}</text>

      ${
        qtyFits
          ? `<rect x="${x + cardWidth - 12 - qtyWidth}" y="${pillTop}" width="${qtyWidth}" height="${SPACING.pillHeight}" rx="12" fill="${PALETTE.secondary}"/>
      <text x="${x + cardWidth - 12 - qtyWidth / 2}" y="${pillBaseline}" text-anchor="middle" font-family="${SANS}" font-size="${qtySize}" font-weight="600" fill="#ffffff">${escapeXml(qtyText)}</text>`
          : `<text x="${x + cardWidth - 14}" y="${pillBaseline}" text-anchor="end" font-family="${SANS}" font-size="14" font-weight="600" fill="${PALETTE.secondary}">${escapeXml(qtyText)}</text>`
      }
    `);
  }

  const badge = `${meta.badgeCount} ${meta.badgeCount > 1 ? "peças prontas para levar" : "peça pronta para levar"}`;
  const badgeWidth = Math.round(badge.length * 8.1 + 40);
  const pageLabel =
    meta.pages > 1 ? `Página ${meta.page + 1} de ${meta.pages}` : "";

  const footerText = `Chame no WhatsApp ${WHATSAPP_NUMBER}`;
  const footerWidth = Math.round(footerText.length * 9.4 + 44);
  const footerTop = HEADER_HEIGHT + gridHeight + 22;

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

  <text x="${PAD + 96}" y="74" font-family="${SERIF}" font-size="34" font-weight="600" fill="${PALETTE.foreground}">${escapeXml(BRAND)}</text>
  <text x="${PAD + 96}" y="100" font-family="${SANS}" font-size="14" fill="${PALETTE.muted}">${escapeXml(SLOGAN)}</text>

  <rect x="${WIDTH - PAD - badgeWidth}" y="52" width="${badgeWidth}" height="44" rx="22" fill="${PALETTE.primary}"/>
  <text x="${WIDTH - PAD - badgeWidth / 2}" y="80" text-anchor="middle" font-family="${SANS}" font-size="16" font-weight="600" fill="#ffffff">${escapeXml(badge)}</text>
  ${
    pageLabel
      ? `<text x="${WIDTH - PAD}" y="116" text-anchor="end" font-family="${SANS}" font-size="13" fill="${PALETTE.muted}">${escapeXml(pageLabel)}</text>`
      : ""
  }

  <line x1="${PAD}" y1="132" x2="${WIDTH - PAD}" y2="132" stroke="${PALETTE.border}" stroke-width="1.2"/>

  ${cards.join("")}

  <line x1="${PAD}" y1="${footerTop}" x2="${WIDTH - PAD}" y2="${footerTop}" stroke="${PALETTE.border}" stroke-width="1.2"/>

  <rect x="${WIDTH / 2 - footerWidth / 2}" y="${footerTop + 18}" width="${footerWidth}" height="46" rx="23" fill="${PALETTE.primary}"/>
  <text x="${WIDTH / 2}" y="${footerTop + 48}" text-anchor="middle" font-family="${SANS}" font-size="17" font-weight="600" fill="#ffffff">${escapeXml(footerText)}</text>
</svg>`;
}

// Card avulso: o mesmo card do folheto, escalado para ocupar uma página
// inteira (1080 px de largura) sem painel branco — só margem folgada ao redor,
// para a peça não parecer imensa.
const CARD_MARGIN = 60;
const CARD_SCALE = (WIDTH - CARD_MARGIN * 2) / 496; // 496 = card do folheto em 2 colunas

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

  <rect x="${x + scale(12)}" y="${pillTop}" width="${priceWidth}" height="${spacing.pillHeight}" rx="${scale(12)}" fill="${PALETTE.primary}"/>
  <text x="${x + scale(12) + priceWidth / 2}" y="${pillBaseline}" text-anchor="middle" font-family="${SERIF}" font-size="${priceSize}" font-weight="600" fill="#ffffff">${escapeXml(price)}</text>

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
// de fotos 4:5, o nome da peça debaixo, a cor e "a partir de R$". Paginada para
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

  const nameSize = 17;
  const metaSize = 12;
  const priceSize = 14;
  const nameMaxChars = Math.floor((colWidth - 12) / (nameSize * 0.55));
  const colorMaxChars = Math.floor((colWidth - 12) / (metaSize * 0.52));

  // Cores com muitos nomes ("Telha/Verde limao/Vermelho/Preto") são quebradas
  // pelo "/" para caber dentro do card.
  const wrapColor = (text: string): string[] => {
    const parts = text.split("/");
    const lines: string[] = [];
    let current = "";

    parts.forEach((part) => {
      const candidate = current ? `${current}/${part}` : part;

      if (candidate.length <= colorMaxChars) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
        }

        current = part;
      }
    });

    if (current) {
      lines.push(current);
    }

    return lines;
  };

  // 15 peças viram 5 + 5 + 5; quando sobra, a linha incompleta fica centralizada,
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
      colorLines: wrapColor(formatColor(item.color)),
      price: cheapest > 0 ? `a partir de ${formatPrice(cheapest)}` : "",
    };
  });

  const rowStart = (row: number): number =>
    rows.slice(0, row).reduce((total, size) => total + size, 0);

  // Todas as linhas têm a mesma altura (nome e cor em duas linhas), então cada
  // página do mostruário sai do mesmo tamanho, seja qual for o número de peças.
  const rowHeight = photoHeight + 26 + 21 + 16 + 18 + 8;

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
  // virar uma página curta.
  const gridTopBase = 300;
  const fullRows = Math.max(rows.length, SHOWCASE_PAGE_SIZE / SHOWCASE_COLUMNS);
  const gridHeight = rows.length * rowHeight + BAND_GAP * (rows.length - 1);
  const height =
    gridTopBase +
    fullRows * rowHeight +
    (fullRows - 1) * BAND_GAP +
    22 +
    46 +
    26;
  const footerTop = height - 72;
  const gridTop =
    gridTopBase + Math.floor((footerTop - 22 - gridTopBase - gridHeight) / 2);

  const badge = "Sob encomenda";
  const badgeWidth = Math.round(badge.length * 8.1 + 40);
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
    rows.length < fullRows
      ? `<text x="${WIDTH / 2}" y="${stepsTop}" text-anchor="middle" font-family="${SERIF}" font-size="24" font-weight="600" fill="${PALETTE.primary}">Como encomendar</text>
  ${steps
    .map(
      (step, i) =>
        `<text x="${WIDTH / 2}" y="${stepsTop + 24 + i * 20}" text-anchor="middle" font-family="${SANS}" font-size="15" fill="${PALETTE.muted}">${escapeXml(step)}</text>`,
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

      const nameTop = y + photoHeight + 26;
      const colorBaseline = nameTop + (caption.nameLines.length - 1) * 21 + 16;
      const priceBaseline =
        colorBaseline + (caption.colorLines.length - 1) * 16 + 18;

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
        `<text x="${x}" y="${nameTop + lineIndex * 21}" font-family="${SERIF}" font-size="${nameSize}" font-weight="600" fill="${PALETTE.foreground}">${escapeXml(line)}</text>`,
    )
    .join("")}
  ${caption.colorLines
    .map(
      (line, lineIndex) =>
        `<text x="${x}" y="${colorBaseline + lineIndex * 16}" font-family="${SANS}" font-size="${metaSize}" fill="${PALETTE.muted}">${escapeXml(line)}</text>`,
    )
    .join("")}
  ${
    caption.price
      ? `<text x="${x}" y="${priceBaseline}" font-family="${SANS}" font-size="${priceSize}" font-weight="600" fill="${PALETTE.primary}">${escapeXml(caption.price)}</text>`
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

  <text x="${PAD + 96}" y="74" font-family="${SERIF}" font-size="34" font-weight="600" fill="${PALETTE.foreground}">${escapeXml(BRAND)}</text>
  <text x="${PAD + 96}" y="100" font-family="${SANS}" font-size="14" fill="${PALETTE.muted}">${escapeXml(SLOGAN)}</text>

  <rect x="${WIDTH - PAD - badgeWidth}" y="52" width="${badgeWidth}" height="44" rx="22" fill="${PALETTE.secondary}"/>
  <text x="${WIDTH - PAD - badgeWidth / 2}" y="80" text-anchor="middle" font-family="${SANS}" font-size="16" font-weight="600" fill="#ffffff">${escapeXml(badge)}</text>

  ${
    pages > 1
      ? `<text x="${WIDTH - PAD}" y="122" text-anchor="end" font-family="${SANS}" font-size="13" fill="${PALETTE.muted}">Página ${safePage + 1} de ${pages}</text>`
      : ""
  }

  <path d="${wavyLine(PAD, WIDTH - PAD, 132)}" fill="none" stroke="${PALETTE.primary}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="13 7" opacity="0.55"/>

  ${
    safePage === 0
      ? `<text x="${WIDTH / 2}" y="204" text-anchor="middle" font-family="${SERIF}" font-size="38" font-weight="600" fill="${PALETTE.foreground}">Não é bem como você queria?</text>
  <text x="${WIDTH / 2}" y="244" text-anchor="middle" font-family="${SERIF}" font-size="32" font-weight="600" fill="${PALETTE.primary}">Encomende do seu jeito!</text>
  <text x="${WIDTH / 2}" y="272" text-anchor="middle" font-family="${SANS}" font-size="15" fill="${PALETTE.muted}">Tapetes, bolsas e mesa posta do tamanho e da cor que você escolher — abaixo, o mostruário</text>`
      : `<text x="${WIDTH / 2}" y="240" text-anchor="middle" font-family="${SERIF}" font-size="30" font-weight="600" fill="${PALETTE.foreground}">Mais peças do mostruário</text>
  <text x="${WIDTH / 2}" y="272" text-anchor="middle" font-family="${SANS}" font-size="15" fill="${PALETTE.muted}">Continuação: encomende do tamanho e da cor que preferir</text>`
  }

  ${drawn.join("")}

  ${stepsBlock}

  <path d="${wavyLine(PAD, WIDTH - PAD, footerTop)}" fill="none" stroke="${PALETTE.primary}" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="13 7" opacity="0.55"/>

  <rect x="${WIDTH / 2 - footerWidth / 2}" y="${footerTop + 18}" width="${footerWidth}" height="46" rx="23" fill="${PALETTE.primary}"/>
  <text x="${WIDTH / 2}" y="${footerTop + 48}" text-anchor="middle" font-family="${SANS}" font-size="17" font-weight="600" fill="#ffffff">${escapeXml(footerText)}</text>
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
  <text x="${WIDTH / 2}" y="214" text-anchor="middle" font-family="${SANS}" font-size="15" fill="${PALETTE.muted}">Escaneie o QR ou use o contato escrito abaixo</text>

  ${cards
    .map(
      (card) => `
  <g transform="rotate(${card.angle}, ${card.centerX}, ${card.centerY})" filter="url(#contact-shadow)">
    <rect x="${card.x}" y="${card.y}" width="${CONTACT_CARD_WIDTH}" height="${CONTACT_CARD_HEIGHT}" rx="18" fill="${PALETTE.card}" stroke="${PALETTE.border}" stroke-width="1.2"/>
    <text x="${card.centerX}" y="${card.y + 32}" text-anchor="middle" font-family="${SANS}" font-size="21" font-weight="600" letter-spacing="1.2" fill="${PALETTE.muted}">${escapeXml(card.channel.label)}</text>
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
