export interface FeaturedGalleryItem {
  productName: string;
  color: string;
}

/**
 * Peças escolhidas para a prévia da galeria da home. É o mostruário oficial de
 * Florisse: entra na galeria do site e também na página "Sob encomenda" do
 * folheto, então a lista é compartilhada entre os dois.
 */
export const FEATURED_GALLERY: FeaturedGalleryItem[] = [
  {
    productName: "Tapete Maravilha",
    color: "alecrim-verde militar",
  },
  {
    productName: "Bolsa Redinha",
    color: "verde militar",
  },
  {
    productName: "Sousplat Tradicional",
    color: "malva",
  },
  {
    productName: "Tapete Nina",
    color: "vermelho",
  },
  {
    productName: "Tapete Hexágono",
    color: "cru-cinza-bege",
  },
  {
    productName: "Tapete Janine",
    color: "cru-marrom-bege",
  },
  {
    productName: "Tapete Cris",
    color: "bordo",
  },
];
