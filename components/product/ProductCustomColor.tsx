import { useMemo } from "react";
import { FaSearch, FaTimes } from "react-icons/fa";

import { Color } from "@/types/color";
import { getSwatchBackground } from "@/utils/gradient";

type ProductCustomColorProps = {
  colors: Color[];

  search: string;
  selectedColors: string[];

  onSearchChange: (value: string) => void;
  onColorToggle: (colorName: string) => void;
  onColorRemove: (colorName: string) => void;
};

export default function ProductCustomColor({
  colors,
  search,
  selectedColors,
  onSearchChange,
  onColorToggle,
  onColorRemove,
}: ProductCustomColorProps) {
  const filteredColors = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return [];
    }

    return colors.filter((color) =>
      color.name.toLowerCase().includes(normalizedSearch),
    );
  }, [colors, search]);

  const selectedColorData = useMemo(
    () =>
      selectedColors
        .map((colorName) => colors.find((color) => color.name === colorName))
        .filter((color): color is Color => Boolean(color)),
    [colors, selectedColors],
  );

  return (
    <div className="border-border/70 bg-muted/10 mt-6 rounded-3xl border p-5">
      <div>
        <p className="text-foreground font-serif text-lg font-semibold">
          Escolha outras cores
        </p>

        <p className="text-muted mt-1 text-sm leading-relaxed">
          Pesquise e selecione as cores que você deseja combinar na sua peça.
        </p>
      </div>

      <div className="relative mt-5">
        <FaSearch
          aria-hidden="true"
          className="text-muted pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-xs"
        />

        <input
          type="text"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Buscar cor..."
          aria-label="Buscar uma cor"
          className="border-border bg-background text-foreground placeholder:text-muted focus:border-primary focus:ring-primary/10 h-11 w-full rounded-full border pr-4 pl-10 text-sm transition-all outline-none focus:ring-2"
        />
      </div>

      {search.trim() && (
        <div className="border-border/70 bg-background mt-4 max-h-48 overflow-y-auto rounded-2xl border p-2">
          {filteredColors.length > 0 ? (
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {filteredColors.map((color) => {
                const isSelected = selectedColors.includes(color.name);

                return (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => onColorToggle(color.name)}
                    aria-pressed={isSelected}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                      isSelected ? "bg-primary/10" : "hover:bg-muted/50"
                    }`}
                  >
                    <span
                      className="border-border h-7 w-7 shrink-0 rounded-full border shadow-sm"
                      style={{
                        background: getSwatchBackground(color),
                      }}
                      aria-hidden="true"
                    />

                    <span className="text-foreground min-w-0 flex-1 truncate text-sm">
                      {color.name}
                    </span>

                    {isSelected && (
                      <span
                        className="text-primary text-xs font-semibold"
                        aria-hidden="true"
                      >
                        ✓
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-muted px-3 py-5 text-center text-sm">
              Nenhuma cor encontrada.
            </p>
          )}
        </div>
      )}

      {selectedColorData.length > 0 && (
        <div className="mt-5">
          <p className="text-muted mb-3 text-xs font-semibold tracking-[0.12em] uppercase">
            Cores escolhidas
          </p>

          <div className="flex flex-wrap gap-2">
            {selectedColorData.map((color) => (
              <div
                key={color.name}
                className="border-border bg-background flex items-center gap-2 rounded-full border py-1.5 pr-3 pl-2"
              >
                <span
                  className="border-border/70 h-6 w-6 rounded-full border"
                  style={{
                    background: getSwatchBackground(color),
                  }}
                  aria-hidden="true"
                />

                <span className="text-foreground max-w-32 truncate text-xs font-medium">
                  {color.name}
                </span>

                <button
                  type="button"
                  onClick={() => onColorRemove(color.name)}
                  aria-label={`Remover cor ${color.name}`}
                  className="text-muted hover:bg-muted hover:text-foreground flex h-5 w-5 cursor-pointer items-center justify-center rounded-full transition-colors"
                >
                  <FaTimes aria-hidden="true" className="text-[9px]" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-primary/5 text-muted mt-5 rounded-xl px-4 py-3 text-xs leading-relaxed">
        A quantidade de cores pode variar conforme o modelo. Combine as cores
        disponíveis e crie uma peça do seu jeito.
      </div>
    </div>
  );
}
