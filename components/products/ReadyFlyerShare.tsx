"use client";

import { useState } from "react";
import { FaDownload } from "react-icons/fa6";

type ReadyFlyerShareProps = {
  indices: number[];
};

const FILE_NAME = "folheto-pronta-entrega.png";

export default function ReadyFlyerShare({ indices }: ReadyFlyerShareProps) {
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");

  const imageUrl = `/api/folheto?itens=${indices.join(",")}&format=png`;

  const downloadFlyer = async () => {
    if (isBusy) {
      return;
    }

    setIsBusy(true);
    setMessage("");

    try {
      const response = await fetch(imageUrl);

      if (!response.ok) {
        throw new Error("Falha ao gerar o folheto.");
      }

      const blob = await response.blob();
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
        <span>
          {isBusy ? "…" : <FaDownload size={14} aria-hidden="true" />}
        </span>
      </button>

    </div>
  );
}
