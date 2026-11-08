import { Maximize, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { iconButtonClass } from "../toolbarStyles";
import { MAX_SCALE, MIN_SCALE, parseZoomPercent, ZOOM_STEP } from "./pdfViewerModel";

interface PdfZoomControlsProps {
  scale: number;
  /** Recibe la escala pedida; quien la aplica la limita al rango permitido. */
  onZoom: (scale: number) => void;
  onFit: () => void;
}

/** Alejar, porcentaje (clic para escribirlo), acercar y ajustar la página. */
export function PdfZoomControls({ scale, onZoom, onFit }: PdfZoomControlsProps) {
  const [zoomDraft, setZoomDraft] = useState<string | null>(null);
  const zoomRef = useRef<HTMLInputElement>(null);
  const editingZoom = zoomDraft !== null;

  useEffect(() => {
    if (editingZoom) zoomRef.current?.select();
  }, [editingZoom]);

  function commitZoomDraft() {
    const typed = parseZoomPercent(zoomDraft);
    if (typed !== null) onZoom(typed);
    setZoomDraft(null);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => onZoom(scale / ZOOM_STEP)}
        disabled={scale <= MIN_SCALE}
        aria-label="Alejar"
        title="Alejar"
        className={iconButtonClass}
      >
        <ZoomOut className="h-4 w-4" />
      </button>
      {editingZoom ? (
        <input
          ref={zoomRef}
          value={zoomDraft}
          inputMode="numeric"
          data-skip-autofocus
          aria-label="Zoom en porcentaje"
          onChange={(event) => setZoomDraft(event.target.value.replace(/[^0-9]/g, ""))}
          onBlur={commitZoomDraft}
          onKeyDown={(event) => {
            // El diálogo cierra con Escape: mientras se escribe, la tecla solo cancela.
            event.stopPropagation();
            if (event.key === "Enter") commitZoomDraft();
            if (event.key === "Escape") setZoomDraft(null);
          }}
          className="h-7 w-[42px] rounded-edge border border-line bg-white px-1 text-center
                  text-[11.5px] font-medium text-ink outline-none
                  focus:border-brand-red/40 focus:ring-3 focus:ring-brand-red/12"
        />
      ) : (
        <button
          type="button"
          onClick={() => setZoomDraft(String(Math.round(scale * 100)))}
          title="Escribir un zoom"
          className="h-7 min-w-[42px] rounded-edge px-1 text-[11.5px] font-medium text-brand-gray
                  outline-none transition-colors hover:bg-fill hover:text-ink
                  focus-visible:ring-3 focus-visible:ring-brand-red/20"
        >
          {Math.round(scale * 100)}%
        </button>
      )}
      <button
        type="button"
        onClick={() => onZoom(scale * ZOOM_STEP)}
        disabled={scale >= MAX_SCALE}
        aria-label="Acercar"
        title="Acercar"
        className={iconButtonClass}
      >
        <ZoomIn className="h-4 w-4" />
      </button>
      <button type="button" onClick={onFit} aria-label="Ajustar la página" title="Ajustar la página" className={iconButtonClass}>
        <Maximize className="h-4 w-4" />
      </button>
    </>
  );
}
