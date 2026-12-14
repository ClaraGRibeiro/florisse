import { ReadyProduct } from "@/types/product";
import { getGalleryItems, getReadyProducts } from "@/lib/products";

/**
 * Máximo de peças por página do folheto: 3 colunas × 3 linhas. Passou de 9, o
 * folheto continua na página seguinte.
 */
export const FOLHETO_PAGE_SIZE = 9;

/**
 * Mostruário "Sob encomenda": 5 colunas × 3 linhas, igual à grade da galeria do
 * site em telas grandes.
 */
export const SHOWCASE_COLUMNS = 5;
export const SHOWCASE_ROWS = 3;
export const SHOWCASE_PAGE_SIZE = SHOWCASE_COLUMNS * SHOWCASE_ROWS;

/**
 * Um modelo com muitas cores ocupa só 3 cards no mostruário: sobram as três
 * primeiras cores da lista. Assim o folheto não vira uma lista interminável de
 * variações do mesmo tapete.
 */
export const SHOWCASE_COLORS_PER_PRODUCT = 3;

/** Peças do mostruário "Sob encomenda", no máximo 3 cores por modelo. */
export function getShowcaseItems() {
  const taken = new Map<string, number>();

  return getGalleryItems().filter((item) => {
    const used = taken.get(item.productName) ?? 0;

    if (used >= SHOWCASE_COLORS_PER_PRODUCT) {
      return false;
    }

    taken.set(item.productName, used + 1);

    return true;
  });
}

/** Quantas páginas o mostruário "Sob encomenda" precisa. */
export function countShowcasePages(): number {
  return Math.ceil(getShowcaseItems().length / SHOWCASE_PAGE_SIZE);
}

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
