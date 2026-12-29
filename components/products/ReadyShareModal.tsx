"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { FaCheck, FaFilePdf, FaImage, FaMinus, FaTimes } from "react-icons/fa";

import ImageWithFallback from "@/components/ui/ImageWithFallback";
import { useModalAccessibility } from "@/hooks/useModalAccessibility";
import { countShowcasePages, FOLHETO_PAGE_SIZE } from "@/lib/folhetoSelection";
import {
  downloadReadyImages,
  downloadReadyPackage,
} from "@/utils/flyerPackage";
import { formatColor } from "@/utils/format";

export type ReadyShareItem = {
  index: number;
  name: string;
  color: string;
  image?: string;
  alt?: string;
};

type ReadyShareModalProps = {
  items: ReadyShareItem[];
};

/**
 * Frase discreta no fim da seção de produtos (só em "Pronta Entrega"): abre
 * uma janela em formato de galeria para escolher quais peças entram no folheto.
 * O download é um PDF (folheto de 6 em 6 peças, um card por peça, o mostruário
 * "Sob encomenda" e a página de contato) ou cada página desse PDF como JPEG
 * avulso.
 */
export default function ReadyShareModal({ items }: ReadyShareModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [excluded, setExcluded] = useState<Record<number, boolean>>({});
  const [isDownloading, setIsDownloading] = useState(false);
  const [progress, setProgress] = useState("");
  const [isDownloadingImages, setIsDownloadingImages] = useState(false);
  const [imageProgress, setImageProgress] = useState("");

  const { dialogRef } = useModalAccessibility({
    isOpen,
    onClose: () => setIsOpen(false),
  });

  const includedItems = items.filter((item) => excluded[item.index] !== true);
  // Folheto de 6 em 6 peças, um card por peça, o mostruário "Sob encomenda"
  // (12 peças por página) e a página de contato no final.
  const totalPages =
    Math.ceil(includedItems.length / FOLHETO_PAGE_SIZE) +
    includedItems.length +
    countShowcasePages() +
    1;

  const toggleItem = (index: number) => {
    setExcluded((current) => ({ ...current, [index]: !current[index] }));
  };

  const allIncluded = includedItems.length === items.length;
  const noneIncluded = includedItems.length === 0;

  const selectAll = () => setExcluded({});

  const deselectAll = () =>
    setExcluded(Object.fromEntries(items.map((item) => [item.index, true])));

  const download = () => {
    if (isDownloading || includedItems.length === 0) {
      return;
    }

    setIsDownloading(true);
    setProgress("");

    downloadReadyPackage(
      includedItems.map((item) => item.index),
      (pages, total) => setProgress(`${pages} de ${total}`),
    )
      .catch(() => undefined)
      .finally(() => {
        setIsDownloading(false);
        setIsOpen(false);
      });
  };

  // Cada página do folheto vira um JPEG separado (folheto, cards, encomenda, contato).
  const downloadImages = () => {
    if (isDownloadingImages || includedItems.length === 0) {
      return;
    }

    setIsDownloadingImages(true);
    setImageProgress("");

    downloadReadyImages(
      includedItems.map((item) => item.index),
      (done, total) => setImageProgress(`${done} de ${total}`),
    )
      .catch(() => undefined)
      .finally(() => {
        setIsDownloadingImages(false);
      });
  };

  return (
    <>
      <p className="text-muted mt-8 text-center text-xs">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="text-muted hover:text-primary cursor-pointer transition-colors"
        >
          Baixar folheto digital
        </button>
      </p>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsOpen(false)}
            className="bg-foreground/40 fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="Escolher as peças do folheto"
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
              className="border-background bg-background flex w-full max-w-2xl flex-col gap-5 rounded-2xl border p-6 shadow-xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-foreground font-serif text-xl font-semibold">
                    Folheto das peças prontas
                  </h3>

                  <p className="text-muted mt-1 text-xs">
                    Clique na peça para incluir ou tirar ela do folheto.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Fechar"
                  className="text-muted hover:text-foreground flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors"
                >
                  <FaTimes aria-hidden="true" />
                </button>
              </div>

              <div className="max-h-[62vh] overflow-y-auto">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {items.map((item) => {
                    const isIncluded = excluded[item.index] !== true;
                    const label = `${item.name} ${formatColor(item.color)}`;

                    return (
                      <button
                        key={item.index}
                        type="button"
                        onClick={() => toggleItem(item.index)}
                        aria-pressed={isIncluded}
                        aria-label={
                          isIncluded
                            ? `Remover ${label} do folheto`
                            : `Incluir ${label} no folheto`
                        }
                        className="group relative block"
                      >
                        <div
                          className={`bg-muted/20 relative aspect-[4/5] overflow-hidden rounded-2xl transition-opacity duration-300 ${
                            isIncluded ? "opacity-100" : "opacity-40"
                          }`}
                        >
                          <ImageWithFallback
                            src={item.image}
                            alt={item.alt || label}
                            fill
                            sizes="(max-width: 767px) 45vw, 30vw"
                            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />

                          <span className="bg-muted/60 absolute bottom-3 left-3 rounded-full px-3 py-1.5 text-xs font-medium text-white shadow-sm backdrop-blur-sm">
                            {item.name}
                          </span>

                          <span
                            aria-hidden="true"
                            className={`absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full text-xs shadow-sm ${
                              isIncluded
                                ? "bg-primary text-primary-foreground"
                                : "bg-background/80 text-muted"
                            }`}
                          >
                            {isIncluded ? <FaCheck /> : <FaMinus />}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-muted text-xs">
                    {includedItems.length} peças · {totalPages} páginas
                  </p>

                  <button
                    type="button"
                    onClick={selectAll}
                    disabled={allIncluded}
                    aria-label="Selecionar todas as peças do folheto"
                    className="border-border/70 bg-background text-muted hover:border-primary/40 hover:text-primary focus-visible:ring-primary cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Selecionar tudo
                  </button>

                  <button
                    type="button"
                    onClick={deselectAll}
                    disabled={noneIncluded}
                    aria-label="Desmarcar todas as peças do folheto"
                    className="border-border/70 bg-background text-muted hover:border-primary/40 hover:text-primary focus-visible:ring-primary cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Desmarcar tudo
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={downloadImages}
                    disabled={isDownloadingImages || includedItems.length === 0}
                    aria-label="Baixar cada página do folheto como imagem"
                    className="border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <FaImage aria-hidden="true" />

                    {isDownloadingImages
                      ? imageProgress
                        ? `Baixando… ${imageProgress}`
                        : "Baixando…"
                      : "Baixar imagens"}
                  </button>

                  <button
                    type="button"
                    onClick={download}
                    disabled={isDownloading || includedItems.length === 0}
                    className="bg-primary text-primary-foreground flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-200 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <FaFilePdf aria-hidden="true" />

                    {isDownloading
                      ? progress
                        ? `Gerando… ${progress}`
                        : "Gerando…"
                      : "Baixar PDF"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
