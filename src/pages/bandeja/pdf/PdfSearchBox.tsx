import { Search } from "lucide-react";
import type { RefObject } from "react";
import { matchCounter } from "./pdfViewerModel";

interface PdfSearchBoxProps {
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (query: string) => void;
  /** 1 para la siguiente coincidencia, -1 para la anterior. */
  onStep: (direction: number) => void;
  matchIndex: number;
  matchTotal: number;
}

/** Buscador del documento: Enter salta a la siguiente coincidencia y Mayús+Enter a la anterior. */
export function PdfSearchBox({ inputRef, query, onQueryChange, onStep, matchIndex, matchTotal }: PdfSearchBoxProps) {
  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5
                    -translate-y-1/2 text-faint"
      />
      <input
        ref={inputRef}
        value={query}
        data-skip-autofocus
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          onStep(event.shiftKey ? -1 : 1);
        }}
        placeholder="Buscar"
        title="Buscar en el documento (Enter para el siguiente)"
        className="h-7 w-44 rounded-edge border border-line bg-canvas pl-7 pr-12
                    text-[12px] text-ink outline-none transition-colors placeholder:text-faint
                    focus:border-brand-red/40 focus:bg-white focus:ring-3 focus:ring-brand-red/12"
      />
      {query.trim() !== "" && (
        <span
          className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px]
                      font-medium text-subtle"
        >
          {matchCounter(matchIndex, matchTotal)}
        </span>
      )}
    </div>
  );
}
