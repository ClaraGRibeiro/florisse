import { ReadyProduct } from "@/types/product";
import { getGalleryItems, getReadyProducts } from "@/lib/products";

/**
 * Máximo de peças por página do folheto: 3 colunas × 2 linhas. São menos peças
 * por página de propósito: card maior, letra maior. Passou de 6, o folheto
 * continua na página seguinte.
 */
export const FOLHETO_PAGE_SIZE = 6;

/**
 * Mostruário "Sob encomenda": 4 colunas × 3 linhas. Menos colunas que a grade
 * da galeria do site porque o folheto é lido no celular e a foto precisa ficar
 * grande o bastante para reconhecer o ponto.
 */
export const SHOWCASE_COLUMNS = 4;
export const SHOWCASE_ROWS = 3;
export const SHOWCASE_PAGE_SIZE = SHOWCASE_COLUMNS * SHOWCASE_ROWS;

/**
 * Mostruário "Sob encomenda": cada modelo aparece uma única vez, na primeira
 * cor da lista. O mostruário serve para mostrar o modelo, não cada variação de
 * cor — quem quer outra cor combina pelo WhatsApp.
 */
export function getShowcaseItems() {
  const seen = new Set<string>();

  return getGalleryItems().filter((item) => {
    if (seen.has(item.productName)) {
      return false;
    }

    seen.add(item.productName);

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
