import { ChevronDown, ChevronUp, RotateCw } from "lucide-react";
import { dividerClass, iconButtonClass } from "../toolbarStyles";

interface PdfPageControlsProps {
  page: number;
  pageCount: number;
  onGoToPage: (page: number) => void;
  onRotate: () => void;
}

/** Página anterior y siguiente con la posición actual, y el giro de 90°. */
export function PdfPageControls({ page, pageCount, onGoToPage, onRotate }: PdfPageControlsProps) {
  return (
    <>
      <button
        type="button"
        onClick={() => onGoToPage(page - 1)}
        disabled={page <= 1}
        aria-label="Página anterior"
        title="Página anterior"
        className={iconButtonClass}
      >
        <ChevronUp className="h-4 w-4" />
      </button>
      <span className="min-w-[42px] text-center text-[11.5px] font-medium text-subtle">
        {page}/{pageCount}
      </span>
      <button
        type="button"
        onClick={() => onGoToPage(page + 1)}
        disabled={page >= pageCount}
        aria-label="Página siguiente"
        title="Página siguiente"
        className={iconButtonClass}
      >
        <ChevronDown className="h-4 w-4" />
      </button>

      <span aria-hidden className={dividerClass} />

      <button type="button" onClick={onRotate} aria-label="Rotar" title="Rotar" className={iconButtonClass}>
        <RotateCw className="h-4 w-4" />
      </button>
    </>
  );
}
