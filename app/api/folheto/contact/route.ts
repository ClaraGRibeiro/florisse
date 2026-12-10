import { buildContactSvg } from "@/lib/flyer";

/**
 * Página final do folheto: "Entre em contato" com os QR de WhatsApp, Instagram,
 * site e Pix. Vai separada do folheto para manter cada resposta dentro do
 * limite de payload das funções da Vercel.
 */
export async function GET() {
  return Response.json(
    { svg: await buildContactSvg() },
    {
      headers: { "Cache-Control": "private, max-age=60" },
    },
  );
}
