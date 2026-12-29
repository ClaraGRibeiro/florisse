import { kit, withKits } from "./sizes";

const rugs = [
  // Tapete Sara
  {
    name: "Tapete Sara",
    category: "Tapetes",
    sales: 0,

    sizes: withKits([
      { label: "65 × 45 cm", price: 35 },
      { label: "100 × 45 cm", price: 70 },
      { label: "120 × 45 cm", price: 100 },
      kit("100 × 45 cm", "100 × 45 cm"),
      kit("65 × 45 cm", "65 × 45 cm", "120 × 45 cm"),
    ]),

    colors: ["verde militar"],

    images: {
      "verde militar": [
        {
          url: "/products/rugs/tapete-sara/verde militar.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-sara/verde militar-2.jpg",
          alt: "65 × 45 cm",
        },
      ],
    },
  },

  // Tapete Cléo
  {
    name: "Tapete Cléo",
    category: "Tapetes",
    sales: 2,

    sizes: withKits([
      { label: "65 × 45 cm", price: 35 },
      { label: "100 × 45 cm", price: 70 },
      { label: "120 × 45 cm", price: 100 },
      kit("100 × 45 cm", "100 × 45 cm"),
      kit("65 × 45 cm", "65 × 45 cm", "120 × 45 cm"),
    ]),

    colors: ["malva", "verde limao"],

    images: {
      malva: [
        {
          url: "/products/rugs/tapete-cleo/malva.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-cleo/malva-2.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-cleo/malva-3.jpg",
          alt: "65 × 45 cm",
        },
      ],
      "verde limao": [
        {
          url: "/products/rugs/tapete-cleo/verde limao.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-cleo/verde limao-2.jpg",
          alt: "65 × 45 cm",
        },
      ],
    },
  },

  // Tapete Cris
  {
    name: "Tapete Cris",
    category: "Tapetes",
    sales: 2,

    sizes: withKits([
      { label: "65 × 45 cm", price: 40 },
      { label: "100 × 45 cm", price: 75 },
      { label: "120 × 45 cm", price: 115 },
      kit("100 × 45 cm", "100 × 45 cm"),
      kit("65 × 45 cm", "65 × 45 cm", "120 × 45 cm"),
    ]),

    colors: ["bordo", "cinza"],

    images: {
      bordo: [
        {
          url: "/products/rugs/tapete-cris/bordo.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-cris/bordo-2.jpg",
          alt: "65 × 45 cm",
        },
      ],
      cinza: [
        {
          url: "/products/rugs/tapete-cris/cinza.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-cris/cinza-2.jpg",
          alt: "65 × 45 cm",
        },
      ],
    },
  },

  // Tapete Nina
  {
    name: "Tapete Nina",
    category: "Tapetes",
    sales: 9,

    sizes: withKits([
      { label: "65 × 45 cm", price: 40 },
      { label: "100 × 45 cm", price: 75 },
      { label: "120 × 45 cm", price: 115 },
      kit("100 × 45 cm", "100 × 45 cm"),
      kit("65 × 45 cm", "65 × 45 cm", "120 × 45 cm"),
    ]),

    colors: [
      "vermelho",
      "malva-bordo",
      "cru-verde militar-vermelho",
      "preto-vermelho",
      "preto-cinza",
      "verde limao-bege",
    ],

    images: {
      vermelho: [
        {
          url: "/products/rugs/tapete-nina/vermelho.jpg",
          alt: "70 × 50 cm",
        },
        {
          url: "/products/rugs/tapete-nina/vermelho-2.jpg",
          alt: "70 × 50 cm",
        },
      ],
      "malva-bordo": [
        {
          url: "/products/rugs/tapete-nina/malva-bordo.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-nina/malva-bordo-2.jpg",
          alt: "65 × 45 cm",
        },
      ],
      "cru-verde militar-vermelho": [
        {
          url: "/products/rugs/tapete-nina/cru-verde militar-vermelho.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-nina/cru-verde militar-vermelho-2.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-nina/cru-verde militar-vermelho-3.jpg",
          alt: "65 × 45 cm",
        },
      ],
      "preto-vermelho": [
        {
          url: "/products/rugs/tapete-nina/preto-vermelho.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-nina/preto-vermelho-2.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-nina/preto-vermelho-3.jpg",
          alt: "65 × 45 cm",
        },
      ],
      "preto-cinza": [
        {
          url: "/products/rugs/tapete-nina/preto-cinza.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-nina/preto-cinza-2.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-nina/preto-cinza-3.jpg",
          alt: "65 × 45 cm",
        },
      ],
      "verde limao-bege": [
        {
          url: "/products/rugs/tapete-nina/verde limao-bege.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-nina/verde limao-bege-2.jpg",
          alt: "65 × 45 cm",
        },
      ],
    },
  },

  // Tapete Janine
  {
    name: "Tapete Janine",
    category: "Tapetes",
    sales: 13,

    sizes: withKits([
      { label: "70 × 50 cm", price: 55 },
      { label: "100 × 50 cm", price: 100 },
      { label: "120 × 50 cm", price: 140 },
      kit("100 × 50 cm", "100 × 50 cm"),
      kit("70 × 50 cm", "70 × 50 cm", "120 × 50 cm"),
    ]),

    colors: [
      "alecrim-verde militar",
      "cru-marrom-bege",
      "bege-alecrim-cru",
      "verde limao-cru",
      "cru-verde militar-alecrim",
      "bege-marrom",
      "multicolorido",
    ],

    images: {
      "alecrim-verde militar": [
        {
          url: "/products/rugs/tapete-janine/alecrim-verde militar.jpg",
          alt: "70 × 50 cm e 170 × 50 cm",
        },
        {
          url: "/products/rugs/tapete-janine/alecrim-verde militar-2.jpg",
          alt: "70 × 50 cm",
        },
      ],

      "cru-marrom-bege": [
        {
          url: "/products/rugs/tapete-janine/cru-marrom-bege.jpg",
          alt: "70 × 50 cm",
        },
        {
          url: "/products/rugs/tapete-janine/cru-marrom-bege-2.jpg",
          alt: "100 × 50 cm",
        },
      ],
      "bege-alecrim-cru": [
        {
          url: "/products/rugs/tapete-janine/bege-alecrim-cru.jpg",
          alt: "100 × 50 cm",
        },
        {
          url: "/products/rugs/tapete-janine/bege-alecrim-cru-2.jpg",
          alt: "100 × 50 cm",
        },
      ],
      "verde limao-cru": [
        {
          url: "/products/rugs/tapete-janine/verde limao-cru.jpg",
          alt: "70 × 50 cm",
        },
        {
          url: "/products/rugs/tapete-janine/verde limao-cru-2.jpg",
          alt: "70 × 50 cm",
        },
      ],

      "cru-verde militar-alecrim": [
        {
          url: "/products/rugs/tapete-janine/cru-verde militar-alecrim.jpg",
          alt: "70 × 50 cm",
        },
        {
          url: "/products/rugs/tapete-janine/cru-verde militar-alecrim-2.jpg",
          alt: "100 × 50 cm",
        },
      ],

      "bege-marrom": [
        {
          url: "/products/rugs/tapete-janine/bege-marrom.jpg",
          alt: "74 × 52 cm",
        },
        {
          url: "/products/rugs/tapete-janine/bege-marrom-2.jpg",
          alt: "74 × 52 cm",
        },
      ],

      multicolorido: [
        {
          url: "/products/rugs/tapete-janine/multicolorido.jpg",
          alt: "100 × 50 cm",
        },
      ],
    },
  },

  // Tapete Tulipas
  {
    name: "Tapete Tulipas",
    category: "Tapetes",

    sizes: withKits([
      { label: "70 × 50 cm", price: 55 },
      { label: "100 × 50 cm", price: 100 },
      { label: "120 × 50 cm", price: 140 },
      kit("100 × 50 cm", "100 × 50 cm"),
      kit("70 × 50 cm", "70 × 50 cm", "120 × 50 cm"),
    ]),

    colors: ["malva-cru-alecrim"],

    images: {
      "malva-cru-alecrim": [
        {
          url: "/products/rugs/tapete-tulipas/malva-cru-alecrim.jpg",
          alt: "65 × 50 cm",
        },
        {
          url: "/products/rugs/tapete-tulipas/malva-cru-alecrim-2.jpg",
          alt: "65 × 50 cm",
        },
      ],
    },
  },

  // Tapete Aline
  {
    name: "Tapete Aline",
    category: "Tapetes",
    sales: 4,

    sizes: withKits([
      { label: "70 × 50 cm", price: 55 },
      { label: "100 × 50 cm", price: 100 },
      { label: "120 × 50 cm", price: 140 },
      kit("100 × 50 cm", "100 × 50 cm"),
      kit("70 × 50 cm", "70 × 50 cm", "120 × 50 cm"),
    ]),

    colors: ["telha-bege", "verde militar-bege", "preto-bege"],

    images: {
      "telha-bege": [
        {
          url: "/products/rugs/tapete-aline/telha-bege.jpg",
          alt: "76 × 53 cm",
        },
        {
          url: "/products/rugs/tapete-aline/telha-bege-2.jpg",
          alt: "76 × 53 cm",
        },
        {
          url: "/products/rugs/tapete-aline/telha-bege-3.jpg",
          alt: "70 × 50 cm",
        },
        {
          url: "/products/rugs/tapete-aline/telha-bege-4.jpg",
          alt: "70 × 50 cm",
        },
      ],
      "verde militar-bege": [
        {
          url: "/products/rugs/tapete-aline/verde militar-bege.jpg",
          alt: "70 × 50 cm",
        },
        {
          url: "/products/rugs/tapete-aline/verde militar-bege-2.jpg",
          alt: "70 × 50 cm",
        },
      ],
      "preto-bege": [
        {
          url: "/products/rugs/tapete-aline/preto-bege.jpg",
          alt: "65 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-aline/preto-bege-2.jpg",
          alt: "65 × 45 cm",
        },
      ],
    },
  },

  // Tapete Gisele
  {
    name: "Tapete Gisele",
    category: "Tapetes",
    sales: 1,

    sizes: withKits([
      { label: "70 × 50 cm", price: 60 },
      { label: "100 × 50 cm", price: 105 },
      { label: "120 × 50 cm", price: 155 },
      kit("100 × 50 cm", "100 × 50 cm"),
      kit("70 × 50 cm", "70 × 50 cm", "120 × 50 cm"),
    ]),

    colors: ["preto-cinza", "telha-verde limao-vermelho-preto"],

    images: {
      "preto-cinza": [
        {
          url: "/products/rugs/tapete-gisele/preto-cinza.jpg",
          alt: "73 × 52 cm",
        },
        {
          url: "/products/rugs/tapete-gisele/preto-cinza-2.jpg",
          alt: "73 × 52 cm",
        },
      ],
      "telha-verde limao-vermelho-preto": [
        {
          url: "/products/rugs/tapete-gisele/telha-verde limao-vermelho-preto.jpg",
          alt: "210 × 65 cm",
        },
      ],
    },
  },

  // Tapete Home
  {
    name: "Tapete Home",
    category: "Tapetes",
    sales: 1,

    sizes: withKits([
      { label: "70 × 50 cm", price: 65 },
      { label: "100 × 50 cm", price: 110 },
      { label: "120 × 50 cm", price: 160 },
      kit("100 × 50 cm", "100 × 50 cm"),
      kit("70 × 50 cm", "70 × 50 cm", "120 × 50 cm"),
    ]),

    colors: ["cru-vermelho"],

    images: {
      "cru-vermelho": [
        {
          url: "/products/rugs/tapete-home/cru-vermelho.jpg",
          alt: "185 × 65 cm",
        },
        {
          url: "/products/rugs/tapete-home/cru-vermelho-2.jpg",
          alt: "185 × 65 cm",
        },
      ],
    },
  },

  // Tapete Harmonia
  {
    name: "Tapete Harmonia",
    category: "Tapetes",
    sales: 2,

    sizes: withKits([
      { label: "70 × 50 cm", price: 70 },
      { label: "100 × 50 cm", price: 115 },
      { label: "120 × 50 cm", price: 170 },
      kit("100 × 50 cm", "100 × 50 cm"),
      kit("70 × 50 cm", "70 × 50 cm", "120 × 50 cm"),
    ]),

    colors: ["bordo-verde militar"],

    images: {
      "bordo-verde militar": [
        {
          url: "/products/rugs/tapete-harmonia/bordo-verde militar.jpg",
          alt: "85 × 50 cm",
        },
        {
          url: "/products/rugs/tapete-harmonia/bordo-verde militar-2.jpg",
          alt: "85 × 50 cm",
        },
      ],
    },
  },

  // Tapete Jaqueline
  {
    name: "Tapete Jaqueline",
    category: "Tapetes",
    sales: 0,

    sizes: withKits([
      { label: "70 × 50 cm", price: 70 },
      { label: "100 × 50 cm", price: 115 },
      { label: "120 × 50 cm", price: 170 },
      kit("100 × 50 cm", "100 × 50 cm"),
      kit("70 × 50 cm", "70 × 50 cm", "120 × 50 cm"),
    ]),

    colors: ["malva-bege"],

    images: {
      "malva-bege": [
        {
          url: "/products/rugs/tapete-jaqueline/malva-bege.jpg",
          alt: "75 × 45 cm",
        },
        {
          url: "/products/rugs/tapete-jaqueline/malva-bege-2.jpg",
          alt: "75 × 45 cm",
        },
      ],
    },
  },

  // Tapete Jaqueline 12 Fios
  {
    name: "Tapete Jaqueline 12 Fios",
    category: "Tapetes",
    sales: 0,

    sizes: withKits([
      { label: "70 × 50 cm", price: 140 },
      { label: "100 × 50 cm", price: 230 },
      { label: "120 × 50 cm", price: 340 },
      kit("100 × 50 cm", "100 × 50 cm"),
      kit("70 × 50 cm", "70 × 50 cm", "120 × 50 cm"),
    ]),

    colors: ["alecrim"],

    images: {
      alecrim: [
        {
          url: "/products/rugs/tapete-jaqueline-12-fios/alecrim.jpg",
          alt: "86 × 42 cm",
        },
        {
          url: "/products/rugs/tapete-jaqueline-12-fios/alecrim-2.jpg",
          alt: "86 × 42 cm",
        },
      ],
    },
  },

  // Tapete Hexágono
  {
    name: "Tapete Hexágono",
    category: "Tapetes",
    sales: 1,

    sizes: withKits([
      { label: "70 × 50 cm", price: 70 },
      { label: "100 × 50 cm", price: 115 },
      { label: "120 × 50 cm", price: 170 },
      kit("100 × 50 cm", "100 × 50 cm"),
      kit("70 × 50 cm", "70 × 50 cm", "120 × 50 cm"),
    ]),

    colors: ["cru-cinza-bege"],

    images: {
      "cru-cinza-bege": [
        {
          url: "/products/rugs/tapete-hexagonos/cru-cinza-bege.jpg",
          alt: "227 × 63 cm",
        },
      ],
    },
  },

  // Tapete Léia Meia-Lua
  {
    name: "Tapete Léia Meia-Lua",
    category: "Tapetes",
    sales: 0,

    sizes: [
      {
        label: "100 × 50 cm",
        price: 150,
      },
    ],

    colors: ["cinza", "telha"],

    images: {
      cinza: [
        {
          url: "/products/rugs/tapete-leia-meia-lua/cinza.jpg",
          alt: "100 × 50 cm",
        },
        {
          url: "/products/rugs/tapete-leia-meia-lua/cinza-2.jpg",
          alt: "100 × 50 cm",
        },
        {
          url: "/products/rugs/tapete-leia-meia-lua/cinza-3.jpg",
          alt: "100 × 50 cm",
        },
      ],
      telha: [
        {
          url: "/products/rugs/tapete-leia-meia-lua/telha.jpg",
          alt: "100 × 48 cm",
        },
        {
          url: "/products/rugs/tapete-leia-meia-lua/telha-2.jpg",
          alt: "100 × 48 cm",
        },
      ],
    },
  },

  // Tapete Moinho
  {
    name: "Tapete Moinho",
    category: "Tapetes",
    sales: 0,

    sizes: [
      {
        label: "100 cm",
        price: 250,
      },
      {
        label: "150 cm",
        price: 565,
      },
      {
        label: "200 cm",
        price: 1000,
      },
    ],

    colors: ["multicolorido"],

    images: {
      multicolorido: [
        {
          url: "/products/rugs/tapete-moinho/multicolorido.jpg",
          alt: "68 cm",
        },
        {
          url: "/products/rugs/tapete-moinho/multicolorido-2.jpg",
          alt: "68 cm",
        },
      ],
    },
  },

  // Tapete Maravilha
  {
    name: "Tapete Maravilha",
    category: "Tapetes",
    sales: 0,

    sizes: [
      {
        label: "100 cm",
        price: 250,
      },
      {
        label: "150 cm",
        price: 565,
      },
      {
        label: "200 cm",
        price: 1000,
      },
    ],

    colors: ["alecrim-verde militar"],

    images: {
      "alecrim-verde militar": [
        {
          url: "/products/rugs/tapete-maravilha/alecrim-verde militar.jpg",
          alt: "105 cm",
        },
        {
          url: "/products/rugs/tapete-maravilha/alecrim-verde militar-2.jpg",
          alt: "105 cm",
        },
      ],
    },
  },
];

export default rugs;
