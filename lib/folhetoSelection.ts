import { ReadyProduct } from "@/types/product";
import { getReadyProducts } from "@/lib/products";

/**
 * Máximo de peças por página do folheto: 3 colunas × 3 linhas. Passou de 9, o
 * folheto continua na página seguinte.
 */
export const FOLHETO_PAGE_SIZE = 9;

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
      (index) => Number.isInteger(index) && index >= 0 && index < items.length,
    )
    .map((index) => ({ index, item: items[index] }));
}
