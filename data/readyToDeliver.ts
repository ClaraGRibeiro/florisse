import { DISCOUNT } from "./config";
import { ProductImage } from "@/types/product";

export type ReadyToDeliver = {
  name: string | null;
  productId: string;
  color: string;
  images: Record<string, ProductImage[]> | null;
  size: string;
  price: number;
  quantity: number;
};

const readyToDeliver: ReadyToDeliver[] = [
  {
    name: null,
    productId: "tapete-sara",
    color: "verde militar",
    images: null,
    size: "65 × 45 cm",
    price: 25,
    quantity: 1,
  },
  {
    name: null,
    productId: "tapete-cleo",
    color: "malva",
    images: {
      malva: [
        {
          url: "/products/rugs/tapete-cleo/malva-2.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-cleo/malva.jpg",
          alt: "65 × 45 cm",
        },
      ],
    },
    size: "65 × 45 cm",
    price: 30,
    quantity: 2,
  },
  {
    name: null,
    productId: "tapete-nina",
    color: "verde limao-bege",
    images: null,
    size: "65 × 45 cm",
    price: 35,
    quantity: 2,
  },
  {
    name: null,
    productId: "tapete-nina",
    color: "preto-cinza",
    images: null,
    size: "65 × 45 cm",
    price: 35,
    quantity: 2,
  },
  {
    name: null,
    productId: "tapete-janine",
    color: "verde limao-cru",
    images: null,
    size: "70 × 50 cm",
    price: 50,
    quantity: 2,
  },
  {
    name: null,
    productId: "tapete-janine",
    color: "bege-marrom",
    images: null,
    size: "74 × 52 cm",
    price: 50,
    quantity: 2,
  },
  {
    name: null,
    productId: "tapete-tulipas",
    color: "malva-cru-alecrim",
    images: null,
    size: "65 × 50 cm",
    price: 55,
    quantity: 2,
  },
  {
    name: null,
    productId: "tapete-aline",
    color: "preto-bege",
    images: null,
    size: "65 × 45 cm",
    price: 55,
    quantity: 2,
  },
  {
    name: null,
    productId: "tapete-jaqueline",
    color: "malva-bege",
    images: null,
    size: "75 × 45 cm",
    price: 75,
    quantity: 1,
  },
  {
    name: null,
    productId: "tapete-jaqueline-12-fios",
    color: "alecrim",
    images: null,
    size: "86 × 42 cm",
    price: 110,
    quantity: 1,
  },
  {
    name: "KIT Mesa Posta Tradicional",
    productId: "trilho-tradicional",
    color: "marrom",
    images: {
      marrom: [
        {
          url: "/products/tableware/trilho-tradicional/marrom-2.jpg",
          alt: "100 × 25 cm e 37 cm",
        },
        {
          url: "/products/tableware/trilho-tradicional/marrom.jpg",
          alt: "100 × 25 cm",
        },
        {
          url: "/products/tableware/sousplat-tradicional/marrom.jpg",
          alt: "37 cm",
        },
      ],
    },
    size: "100 × 25 cm e 37 cm",
    price: (25 + 25 + 25 + 25 + 25 + 25) * DISCOUNT + 45,
    quantity: 1,
  },

  {
    name: null,
    productId: "tapete-leia-meia-lua",
    color: "cinza",
    images: null,
    size: "100 × 50 cm",
    price: 130,
    quantity: 1,
  },
  {
    name: null,
    productId: "tapete-leia-meia-lua",
    color: "telha",
    images: null,
    size: "100 × 48 cm",
    price: 130,
    quantity: 1,
  },
  {
    name: null,
    productId: "tapete-moinho",
    color: "multicolorido",
    images: null,
    size: "68 cm",
    price: 70,
    quantity: 1,
  },
  {
    name: null,
    productId: "trilho-losango",
    color: "verde militar-cru-telha",
    images: null,
    size: "120 × 35 cm",
    price: 75,
    quantity: 1,
  },
];

export default readyToDeliver;
