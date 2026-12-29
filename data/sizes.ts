import { DISCOUNT } from "./config";
import type { ProductSize } from "../types/product";

/**
 * Marca de kit: tamanho (ou tamanhos) do próprio produto que formam o kit.
 * O preço e o label são derivados dos sizes cadastrados acima.
 */
export function kit(...sizes: string[]): { kit: string[] } {
  return { kit: sizes };
}

/**
 * Monta os sizes de um produto: os avulsos ficam como estão e cada kit
 * recebe label, price e noDiscount calculados a partir dos avulsos.
 *
 * sizes: withKits([
 *   { label: "65 × 45 cm", price: 35 },
 *   { label: "120 × 45 cm", price: 100 },
 *   kit("65 × 45 cm", "65 × 45 cm", "120 × 45 cm"),
 * ])
 */
export function withKits(
  sizes: (ProductSize | { kit: string[] })[],
): ProductSize[] {
  const avulsos: ProductSize[] = [];
  for (const size of sizes) {
    if (!isKit(size)) avulsos.push(size);
  }

  return sizes.map((size) =>
    isKit(size) ? buildKit(avulsos, size.kit) : size,
  );
}

function isKit(
  size: ProductSize | { kit: string[] },
): size is { kit: string[] } {
  return "kit" in size;
}

function buildKit(avulsos: ProductSize[], parts: string[]): ProductSize {
  const itens = parts.map((label) => {
    const avulso = avulsos.find((size) => size.label === label);
    if (!avulso) {
      throw new Error(`Kit usa um tamanho que não existe: "${label}"`);
    }
    return { label, price: avulso.price };
  });

  const noDiscount = itens.reduce((sum, item) => sum + item.price, 0);
  const pieces = itens.length;

  const group = new Map<string, number>();
  for (const item of itens) {
    group.set(item.label, (group.get(item.label) ?? 0) + 1);
  }

  const composition = [...group.entries()]
    .map(([label, qty]) => `${qty} (${label})`)
    .join(" e ");

  return {
    label: `KIT ${pieces} peças: ${composition}`,
    price: Math.round(noDiscount * DISCOUNT * 100) / 100,
    noDiscount,
  };
}
