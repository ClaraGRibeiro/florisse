import { buildFlyerPng, buildFlyerSvg, buildFlyerText } from "@/lib/flyer";
import { getReadyProducts } from "@/lib/products";

export async function GET(request: Request) {
  const url = new URL(request.url);

  const readyProducts = getReadyProducts();

  const itensParam = url.searchParams.get("itens");

  const selectedIndexes = (itensParam ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .map(Number)
    .filter(
      (index) =>
        Number.isInteger(index) && index >= 0 && index < readyProducts.length,
    );

  if (itensParam && selectedIndexes.length === 0) {
    return Response.json(
      { error: "Nenhuma peça pronta para compartilhar." },
      { status: 400 },
    );
  }

  const items = selectedIndexes.length
    ? selectedIndexes.map((index) => readyProducts[index])
    : readyProducts;

  if (items.length === 0) {
    return Response.json(
      { error: "Nenhuma peça pronta para compartilhar." },
      { status: 400 },
    );
  }

  const format = url.searchParams.get("format") ?? "png";

  if (format === "svg") {
    return new Response(await buildFlyerSvg(items), {
      headers: {
        "Content-Type": "image/svg+xml",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  if (format === "text") {
    return Response.json({
      text: buildFlyerText(items),
      count: items.length,
    });
  }

  const png = await buildFlyerPng(items);

  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition":
        'attachment; filename="folheto-florisse-croche.png"',
      "Cache-Control": "public, max-age=300",
    },
  });
}
