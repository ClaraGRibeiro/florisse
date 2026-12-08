import { buildCardSvg } from "@/lib/flyer";
import { getReadyProducts } from "@/lib/products";
import { formatPath } from "@/utils/format";

/**
 * SVG de um card avulso (uma página do PDF). Um pedido por página mantém cada
 * resposta abaixo do limite de payload das funções da Vercel (4,5 MB).
 *
 * `item`: índice na lista de peças prontas (a mesma ordem do folheto).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const index = Number(url.searchParams.get("item"));

  const items = getReadyProducts();

  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= items.length
  ) {
    return Response.json(
      { error: "Peça pronta não encontrada." },
      { status: 400 },
    );
  }

  const item = items[index];

  return Response.json(
    {
      name: `${formatPath(`${item.name}-${item.readyColor}`)}.jpg`,
      svg: await buildCardSvg(item),
    },
    {
      headers: { "Cache-Control": "private, max-age=60" },
    },
  );
}