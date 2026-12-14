import { buildShowcaseSvg } from "@/lib/flyer";
import { countShowcasePages } from "@/lib/folhetoSelection";

/**
 * Páginas do mostruário "Sob encomenda" do PDF: todas as peças e cores da
 * galeria, na grade do site, de 12 em 12. Um SVG por resposta (o mostruário
 * inteiro pesaria mais do que o limite de payload da Vercel), rasterizado no
 * navegador (a Vercel não tem fontes).
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const requested = Number(params.get("page") ?? 0);
  const pages = countShowcasePages();
  const page = Number.isInteger(requested)
    ? Math.min(Math.max(requested, 0), pages - 1)
    : 0;

  return Response.json(
    { page, pages, svg: await buildShowcaseSvg(page) },
    {
      headers: { "Cache-Control": "private, max-age=60" },
    },
  );
}
