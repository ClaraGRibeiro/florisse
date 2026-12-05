"use client";

import { useState } from "react";

import { downloadReadyPackage } from "@/utils/flyerPackage";

// Easter egg: dez cliques seguidos no chip "Pronta Entrega" baixam o ZIP com
// o folheto e um card por peça. Nada muda na tela: é invisível para quem não
// sabe do truque.
const READY_EGG_TAPS = 10;

type SortOption = "relevancia" | "menor-preco" | "maior-preco" | "az" | "za";

type ProductFiltersProps = {
  category: string;
  setCategory: (category: string) => void;
  filters: string[];
  categoryCounts: Record<string, number>;
  search: string;
  setSearch: (search: string) => void;
  resultCount: number;
  readyIndices: number[];
  sort: SortOption;
  setSort: (sort: SortOption) => void;
};

export default function ProductFilters({
  category,
  setCategory,
  filters,
  categoryCounts,
  search,
  setSearch,
  resultCount,
  readyIndices,
  sort,
  setSort,
}: ProductFiltersProps) {
  const [readyTaps, setReadyTaps] = useState(0);
  const [isPackageBusy, setIsPackageBusy] = useState(false);

  const totalProducts = filters
    .filter((filter) => filter !== "Pronta Entrega")
    .reduce((total, filter) => total + (categoryCounts[filter] ?? 0), 0);

  const downloadPackage = () => {
    if (isPackageBusy) {
      return;
    }

    setIsPackageBusy(true);

    downloadReadyPackage(readyIndices)
      .catch(() => undefined)
      .finally(() => setIsPackageBusy(false));
  };

  const handleFilterClick = (filter: string) => {
    setCategory(filter);

    if (filter !== "Pronta Entrega") {
      setReadyTaps(0);

      return;
    }

    const nextTaps = readyTaps + 1;

    if (nextTaps < READY_EGG_TAPS) {
      setReadyTaps(nextTaps);

      return;
    }

    setReadyTaps(0);
    downloadPackage();
  };

  return (
    <div className="mt-10 flex flex-col items-center gap-4">
      <div className="w-full max-w-2xl">
        <label htmlFor="search-products" className="sr-only">
          Buscar produtos
        </label>

        <div className="border-border bg-background focus-within:border-primary/50 focus-within:ring-primary/10 relative flex items-center rounded-full border shadow-sm transition-all focus-within:ring-2">
          <svg
            className="text-muted ml-4 h-5 w-5 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="11"
              cy="11"
              r="6.5"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="M16 16L20 20"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>

          <input
            id="search-products"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="O que você está procurando?"
            autoComplete="off"
            className="text-foreground placeholder:text-muted min-w-0 flex-1 bg-transparent px-3 py-3.5 text-sm outline-none sm:text-base"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Limpar busca"
              className="text-muted hover:text-foreground mr-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors"
            >
              <span aria-hidden="true" className="text-lg leading-none">
                ×
              </span>
            </button>
          )}
        </div>

        <p className="text-muted mt-2 text-center text-xs sm:text-sm">
          {search.trim()
            ? `${resultCount} ${resultCount === 1 ? "resultado encontrado" : "resultados encontrados"}`
            : "Busque por nome, categoria, cor ou tamanho"}
        </p>
      </div>

      <div className="bg-muted/10 flex flex-wrap justify-center gap-2 rounded-full p-1.5">
        <button
          type="button"
          onClick={() => handleFilterClick("Todos")}
          className={`relative flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-all duration-300 ${
            category === "Todos"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "border-border bg-background text-muted hover:border-primary/30 hover:text-primary border"
          }`}
        >
          Todos
          {totalProducts !== undefined && (
            <span
              className={`text-xs ${
                category === "Todos"
                  ? "text-primary-foreground/80"
                  : "text-muted"
              }`}
            >
              {totalProducts}
            </span>
          )}
        </button>

        {filters.map((filter) => {
          const isReady = filter === "Pronta Entrega";

          return (
            <button
              key={filter}
              type="button"
              onClick={() => handleFilterClick(filter)}
              className={`relative flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-sm transition-all duration-300 ${
                category === filter
                  ? isReady
                    ? "bg-primary text-primary-foreground shadow-primary/20 shadow-md"
                    : "bg-primary text-primary-foreground shadow-sm"
                  : isReady
                    ? "border-primary/40 bg-primary/10 text-primary hover:border-primary/60 hover:bg-primary/15 hover:shadow-sm"
                    : "border-border bg-background text-muted hover:border-primary/30 hover:text-primary border"
              } ${isReady ? "border font-semibold" : "font-medium"}`}
            >
              {isReady && (
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                    category === filter
                      ? "bg-primary-foreground/15 text-primary-foreground"
                      : "bg-primary/15 text-primary"
                  }`}
                >
                  ✦
                </span>
              )}

              <span>{filter}</span>

              {categoryCounts[filter] !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                    category === filter
                      ? "bg-primary-foreground/15 text-primary-foreground/80"
                      : isReady
                        ? "text-primary"
                        : "text-muted"
                  }`}
                >
                  {categoryCounts[filter]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {category === "Pronta Entrega" ? (
        <>
          <div className="border-primary/20 bg-primary/5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-4 py-3.5 shadow-sm">
            <p className="text-foreground/80 text-sm leading-relaxed text-center">
              <span className="text-primary font-semibold">
                <span>✦</span> DISPONÍVEL AGORA!
              </span>{" "}
              Essas peças já estão prontas! Escolha e
              fale comigo pelo WhatsApp!
            </p>
          </div>
        </>
      ) : (
        <div className="flex items-center gap-2">
          <span className="text-muted text-sm">Ordenar por</span>

          <div className="relative">
            <select
              id="sort-products"
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOption)}
              className="border-border/70 bg-background text-foreground hover:border-primary/40 focus:border-primary focus:ring-primary/10 cursor-pointer appearance-none rounded-full border py-2.5 pr-10 pl-4 text-sm font-medium shadow-sm transition-all duration-200 outline-none hover:shadow-md focus:ring-2"
            >
              <option value="relevancia">Relevância</option>

              <option value="menor-preco">Menor preço</option>

              <option value="maior-preco">Maior preço</option>

              <option value="az">A - Z</option>

              <option value="za">Z - A</option>
            </select>

            <svg
              className="text-muted pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M5 7.5L10 12.5L15 7.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
