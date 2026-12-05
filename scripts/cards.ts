import { writeFileSync } from "node:fs";
import path from "node:path";

import { buildCardImage, buildFlyerPng } from "@/lib/flyer";
import { getReadyProducts } from "@/lib/products";
import { createZip } from "@/utils/zip";
import { formatPath } from "@/utils/format";

const DEFAULT_OUTPUT = "cards-pronta-entrega.zip";

// 1080 × 1350 é o 4:5 do Instagram: a foto fica um pouco mais curta.
const INSTAGRAM_HEIGHT = 1350;

function getFlag(args: string[], flag: string): string | null {
  const index = args.indexOf(flag);

  return index >= 0 ? (args[index + 1] ?? null) : null;
}

async function main() {
  const args = process.argv.slice(2);

  if (args.includes("--help")) {
    console.log(
      [
        "Gera um ZIP com um card (1080 px) para cada peça pronta para entregar.",
        "",
        "Uso:",
        "  npm run cards",
        "  npm run cards -- --ig            # cards 1080 × 1350 (4:5, Instagram)",
        "  npm run cards -- --jpg           # JPEG (~5x menor) em vez de PNG",
        "  npm run cards -- --itens 0,2,5  # só algumas peças (ordem do folheto)",
        "  npm run cards -- --out minha-pasta/cards.zip",
      ].join("\n"),
    );

    return;
  }

  const items = getReadyProducts();
  const instagram = args.includes("--ig");
  const jpeg = args.includes("--jpg");
  const extension = jpeg ? "jpg" : "png";
  const output = getFlag(args, "--out") ?? DEFAULT_OUTPUT;
  const itens = getFlag(args, "--itens");

  const selected = itens
    ? itens
        .split(",")
        .map((value) => Number(value.trim()))
        .filter(
          (index) =>
            Number.isInteger(index) && index >= 0 && index < items.length,
        )
        .map((index) => items[index])
    : items;

  if (selected.length === 0) {
    console.error("Nenhuma peça pronta para entrega encontrada.");
    process.exitCode = 1;

    return;
  }

  const entries = [];

  const flyer = await buildFlyerPng(selected);

  entries.push({ name: "folheto-pronta-entrega.png", data: flyer });

  for (const item of selected) {
    const name = `${formatPath(`${item.name}-${item.readyColor}`)}.${extension}`;
    const image = await buildCardImage(item, {
      height: instagram ? INSTAGRAM_HEIGHT : undefined,
      format: jpeg ? "jpeg" : "png",
    });

    entries.push({ name, data: image });

    console.log(
      `✓ ${name} — ${item.readySize} · R$ ${item.readyPrice} (${Math.round(image.length / 1024)} KB)`,
    );
  }

  const zip = createZip(entries);
  const file = path.resolve(output);

  writeFileSync(file, zip);

  console.log(
    `\n${entries.length} cards em ${file} (${(zip.length / 1024 / 1024).toFixed(1)} MB)`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
