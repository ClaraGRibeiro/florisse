import { ReadyProduct } from "@/types/product";
import { getReadyProducts } from "@/lib/products";

/**
 * Resolve o parâmetro `itens` (índices da lista de peças prontas) usado pelo
 * folheto e pelos cards. Vazio = todas as peças.
 */
export function selectReadyItems(
  raw: string | null,
): { index: number; item: ReadyProduct }[] {
  const items = getReadyProducts();

  if (!raw) {
    return items.map((item, index) => ({ index, item }));
  }

  return raw
    .split(",")
    .map((value) => Number(value.trim()))
    .filter(
      (index) =>
        Number.isInteger(index) && index >= 0 && index < items.length,
    )
    .map((index) => ({ index, item: items[index] }));
}