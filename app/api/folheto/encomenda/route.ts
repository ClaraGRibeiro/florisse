import { buildShowcaseSvg } from "@/lib/flyer";

/**
 * Página "Sob encomenda" do PDF: o mostruário da galeria, com as mesmas peças
 * da prévia da galeria do site. Um SVG por resposta, rasterizado no navegador
 * (a Vercel não tem fontes).
 */
export async function GET() {
  return Response.json(
    { svg: await buildShowcaseSvg() },
    {
      headers: { "Cache-Control": "private, max-age=60" },
    },
  );
}
