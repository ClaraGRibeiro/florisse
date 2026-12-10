import { buildFlyerSvg } from "@/lib/flyer";
import { FOLHETO_PAGE_SIZE, selectReadyItems } from "@/lib/folhetoSelection";

/**
 * Entrega em JSON o folheto e o índice das peças escolhidas. O navegador
 * rasteriza cada SVG e monta o PDF (folheto na primeira página, um card por
 * página e o contato no final) — assim a tipografia usa as fontes do
 * dispositivo, já que servidores como a Vercel não têm fontes instaladas (o
 * texto viraria □□□□).
 *
 * O folheto é entregue de 9 em 9 peças: `page` escolhe qual pedaço (0, 1, 2…),
 * e `pages` diz quantos pedaços existem. Um SVG por resposta mantém cada resposta
 * abaixo do limite de payload das funções da Vercel (4,5 MB).
 *
 * `itens`: índices da lista de peças prontas (vazio = todas).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);

  const selected = selectReadyItems(url.searchParams.get("itens"));

  if (selected.length === 0) {
    return Response.json(
      { error: "Nenhuma peça pronta para compartilhar." },
      { status: 400 },
    );
  }

  const pages = Math.ceil(selected.length / FOLHETO_PAGE_SIZE);
  const page = Number(url.searchParams.get("page") ?? 0);

  if (!Number.isInteger(page) || page < 0 || page >= pages) {
    return Response.json(
      { error: "Página do folheto não existe." },
      { status: 400 },
    );
  }

  const items = selected
    .slice(page * FOLHETO_PAGE_SIZE, (page + 1) * FOLHETO_PAGE_SIZE)
    .map((entry) => entry.item);

  return Response.json(
    {
      count: selected.length,
      indexes: selected.map((entry) => entry.index),
      page,
      pages,
      folhetoSvg: await buildFlyerSvg(items, {
        badgeCount: selected.length,
        page,
        pages,
      }),
    },
    {
      headers: { "Cache-Control": "private, max-age=60" },
    },
  );
}
