<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Catalogo: como funcionam as vendas

As vendas são do **modelo inteiro**, nunca por tamanho.

```ts
{
  name: "Tapete Janine",
  category: "Tapetes",
  sales: 13, // vendas gerais do modelo
  sizes: [
    { label: "70 × 50 cm", price: 50 },
    { label: "170 × 50 cm", price: 110 },
  ],
  colors: [...],
  images: {...},
}
```

- `sales` fica no produto (`data/rugs.ts`, `data/tableware.ts`, `data/bags.ts`) e é lido em `lib/products.ts`, `lib/relatedProducts.ts`, `components/products/ProductCard.tsx`, `components/product/ProductGallery.tsx`, `components/layout/Hero.tsx` e `components/layout/Products.tsx`.
- `sizes` não tem campo `sales`: só `label`, `price` e `noDiscount` (kit).
- Kits não são escritos à mão: `data/sizes.ts` tem `withKits` e `kit(...)`, que derivam
  `label`, `price` e `noDiscount` dos tamanhos avulsos do modelo.

  ```ts
  sizes: withKits([
    { label: "70 × 50 cm", price: 55 },
    { label: "120 × 50 cm", price: 150 },
    kit("120 × 50 cm", "120 × 50 cm"), // KIT 2 peças: 2 (120 × 50 cm)
    kit("70 × 50 cm", "70 × 50 cm", "120 × 50 cm"),
  ])
  ```

  Mudar o `price` de um tamanho avulso atualiza automaticamente todos os kits do modelo.
