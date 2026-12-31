const bags = [
  {
    name: "Bolsa Redinha",
    category: "Bolsas",
    sales: 0,
    sizes: [
      {
        label: "30 × 30 × 10 cm",
        price: 75,
      },
    ],
    colors: ["verde militar"],
    images: {
      "verde militar": [
        {
          url: "/products/bags/bolsa-redinha/verde militar.jpg",
          alt: "30 × 30 × 10 cm",
        },
      ],
    },
  },
  {
    name: "Bolsa Hobo",
    category: "Bolsas",
    sales: 1,
    sizes: [
      {
        label: "35 × 35 × 10 cm",
        price: 75,
      },
    ],
    colors: ["cru-bege", "cru"],
    images: {
      "cru-bege": [
        {
          url: "/products/bags/bolsa-hobo/cru-bege.jpg",
          alt: "35 × 35 × 10 cm",
        },
      ],
      cru: [
        {
          url: "/products/bags/bolsa-hobo/cru.jpg",
          alt: "40 × 40 × 10 cm",
        },
        {
          url: "/products/bags/bolsa-hobo/cru-2.jpg",
          alt: "40 × 40 × 10 cm",
        },
      ],
    },
  },
];

export default bags;
