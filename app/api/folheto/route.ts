import { buildFlyerSvg } from "@/lib/flyer";
import { selectReadyItems } from "@/lib/folhetoSelection";

/**
 * Entrega em JSON o folheto e o índice das peças escolhidas. O navegador
 * rasteriza cada SVG e monta o PDF (folheto na primeira página, um card por
 * página) — assim a tipografia usa as fontes do dispositivo, já que servidores
 * como a Vercel não têm fontes instaladas (o texto viraria □□□□).
 *
 * Os cards são pedidos um a um em /api/folheto/card: um SVG por página, cada
 * resposta abaixo do limite de payload das funções da Vercel.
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

  return Response.json(
    {
      count: selected.length,
      indexes: selected.map((entry) => entry.index),
      folhetoSvg: await buildFlyerSvg(selected.map((entry) => entry.item)),
    },
    {
      headers: { "Cache-Control": "private, max-age=60" },
    },
  );
}
