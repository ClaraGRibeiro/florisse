// "Multicolorido" não é um tom só: é um arco-íris. As faixas seguem a mesma
// geometria diagonal (135deg) usada nas peças que têm mais de uma cor.
export const RAINBOW_COLORS = [
  "#d94f4f", // vermelho
  "#e97945", // laranja
  "#f2c14e", // amarelo
  "#6fa06b", // verde
  "#4a7fb5", // azul
  "#8a6fb0", // violeta
];

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

export function isMulticolorido(color: string): boolean {
  return normalize(color).includes("multicolorido");
}

function hardStops(colors: string[]): string {
  const step = 100 / colors.length;

  return colors
    .map(
      (color, index) =>
        `${color} ${(index * step).toFixed(2)}%, ${color} ${((index + 1) * step).toFixed(2)}%`,
    )
    .join(", ");
}

export function getGradient(hex: string[]) {
  if (hex.length === 0) return "#000000";
  if (hex.length === 1) return hex[0];

  return `linear-gradient(135deg, ${hardStops(hex)})`;
}

/**
 * Fundo de um swatch de cor: arco-íris para "multicolorido", faixas diagonais
 * quando a peça tem mais de uma cor e cor sólida nos demais casos.
 */
export function getSwatchBackground(color: {
  name?: string;
  hex: string | string[];
}): string {
  const hexes = getSwatchColors(color);

  if (hexes.length === 1) {
    return hexes[0];
  }

  return `linear-gradient(135deg, ${hardStops(hexes)})`;
}

/**
 * Tons de um swatch: "multicolorido" é sempre o arco-íris, as demais cores
 * ficam com um tom (ou os poucos tons de uma peça bi/tricolor).
 */
export function getSwatchColors(color: {
  name?: string;
  hex: string | string[];
}): string[] {
  if (isMulticolorido(color.name ?? "")) {
    return RAINBOW_COLORS;
  }

  const hex = Array.isArray(color.hex) ? color.hex : [color.hex];

  return hex.length > 0 ? hex : ["#000000"];
}
