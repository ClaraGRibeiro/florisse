"use client";

import { useState } from "react";
import { FaDownload } from "react-icons/fa6";

type ReadyFlyerShareProps = {
  indices: number[];
};

const FILE_NAME = "folheto-pronta-entrega.png";

/**
 * O folheto é montado como SVG no servidor e convertido em PNG aqui, no
 * navegador. Assim a tipografia usa as fontes do dispositivo: servidores
 * como a Vercel não têm fontes instaladas, e o texto virava □□□□.
 */
async function rasterizeSvg(svg: string): Promise<Blob> {
  const objectUrl = URL.createObjectURL(
    new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
  );

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();

      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error("Falha ao renderizar o folheto."));
      element.src = objectUrl;
    });

    const width = image.width || 1080;
    const height = image.height || 1400;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Navegador não suporta gerar a imagem.");
    }

    context.drawImage(image, 0, 0, width, height);

    const png = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/png");
    });

    if (!png) {
      throw new Error("Falha ao converter o folheto em PNG.");
    }

    return png;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export default function ReadyFlyerShare({ indices }: ReadyFlyerShareProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");

  const downloadFlyer = async () => {
    if (isBusy) {
      return;
    }

    setIsBusy(true);
    setMessage("");

    try {
      const query = `itens=${indices.join(",")}`;

      const response = await fetch(`/api/folheto?${query}&format=svg`);

      if (!response.ok) {
        throw new Error("Falha ao gerar o folheto.");
      }

      let blob: Blob;

      try {
        blob = await rasterizeSvg(await response.text());
      } catch {
        // Fallback: PNG renderado no servidor (funciona onde há fontes).
        const fallback = await fetch(`/api/folheto?${query}&format=png`);

        if (!fallback.ok) {
          throw new Error("Falha ao gerar o folheto.");
        }

        blob = await fallback.blob();
      }

      const objectUrl = URL.createObjectURL(blob);

      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = FILE_NAME;
      anchor.click();

      URL.revokeObjectURL(objectUrl);

      setMessage("Folheto salvo no seu dispositivo.");
    } catch {
      setMessage("Não foi possível baixar o folheto. Tente novamente.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={downloadFlyer}
        className="bg-primary text-primary-foreground hover:bg-primary-hover focus-visible:ring-primary flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold shadow-md transition-all duration-300 hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        {isBusy ? (
          <span>Montando folheto…</span>
        ) : (
          <>
            <FaDownload size={14} aria-hidden="true" />
            <span>Baixar folheto</span>
          </>
        )}
      </button>

      {message && (
        <p className="text-secondary text-xs font-semibold">{message}</p>
      )}
    </div>
  );
}
