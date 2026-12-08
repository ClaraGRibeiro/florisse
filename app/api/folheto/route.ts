import { buildCardSvg, buildFlyerSvg } from "@/lib/flyer";
import { getReadyProducts } from "@/lib/products";
import { formatPath } from "@/utils/format";

/**
 * Entrega em JSON o folheto e um card por peça pronta. O navegador rasteriza
 * cada SVG e monta o ZIP — assim a tipografia usa as fontes do dispositivo, já
 * que servidores como a Vercel não têm fontes instaladas (o texto viraria □□□□).
 *
 * `itens`: índices da lista de peças prontas (vazio = todas).
 */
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

  const cards = await Promise.all(
    items.map(async (item) => ({
      name: `${formatPath(`${item.name}-${item.readyColor}`)}.jpg`,
      svg: await buildCardSvg(item),
    })),
  );

  return Response.json(
    {
      count: items.length,
      folhetoSvg: await buildFlyerSvg(items),
      cards,
    },
    {
      headers: { "Cache-Control": "private, max-age=60" },
    },
  );
}
