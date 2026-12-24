const bags = [
  {
    name: "Bolsa Redinha",
    category: "Bolsas",
    sales: 1,
    sizes: [
      {
        label: "30 × 30 × 10 cm",
        price: 80,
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
        label: "40 × 40 × 10 cm",
        price: 180,
      },
    ],
    colors: ["cru-bege"
      //apaga , "cru"
    ],
    images: {
      "cru-bege": [
        {
          url: "/products/bags/bolsa-hobo/cru-bege.jpg",
          alt: "40 × 40 × 10 cm",
        },
      ],
      //apaga "cru": [
      //apaga   {
      //apaga     url: "/products/bags/bolsa-hobo/cru.jpg",
      //apaga     alt: "40 × 40 × 10 cm",
      //apaga   },
      //apaga   {
      //apaga     url: "/products/bags/bolsa-hobo/cru-2.jpg",
      //apaga     alt: "40 × 40 × 10 cm",
      //apaga   },
      //apaga ],
    },
  },
];

export default bags;
