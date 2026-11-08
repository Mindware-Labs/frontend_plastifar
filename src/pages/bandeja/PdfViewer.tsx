import { useRef, useState } from "react";
import { Spinner } from "../../components/ui/Spinner";
import { createPortal } from "../../lib/portal";
import { PdfPage } from "./pdf/PdfPage";
import { PdfPageControls } from "./pdf/PdfPageControls";
import { PdfSearchBox } from "./pdf/PdfSearchBox";
import { clampScale, fitScale } from "./pdf/pdfViewerModel";
import { PdfZoomControls } from "./pdf/PdfZoomControls";
import { usePdfDocument } from "./pdf/usePdfDocument";
import { usePdfLayout } from "./pdf/usePdfLayout";
import { usePdfPageTracker } from "./pdf/usePdfPageTracker";
import { canHighlight, usePdfSearch } from "./pdf/usePdfSearch";
import { dividerClass } from "./toolbarStyles";
import "./pdf/pdfTextLayer.css";

interface PdfViewerProps {
  url: string;
  /** Hueco de la barra del modal donde se dibujan zoom, páginas y giro. */
  toolbarSlot: HTMLElement | null;
  /** El bucket no dejó leer el archivo: el modal vuelve al visor del navegador. */
  onUnavailable: () => void;
}

/** Visor de PDF con páginas apiladas, búsqueda, zoom, salto de página y giro; los controles van a la barra del modal. */
export function PdfViewer({ url, toolbarSlot, onUnavailable }: PdfViewerProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const doc = usePdfDocument(url, onUnavailable);
  const [zoom, setZoom] = useState<"fit" | number>(1);
  const [rotation, setRotation] = useState(0);
  const { viewer, base } = usePdfLayout(scrollRef, doc, rotation);
  const { searchRef, ...search } = usePdfSearch(scrollRef);
  const { page, trackPage, goToPage } = usePdfPageTracker(scrollRef);

  const scale = zoom === "fit" ? fitScale(base, viewer) : zoom;
  const ready = doc !== null && scale > 0;

  return (
    <>
      <div ref={scrollRef} onScroll={trackPage} className="h-full overflow-auto">
        {ready ? (
          <div className="flex flex-col items-center gap-3 py-5">
            {Array.from({ length: doc.numPages }, (_, position) => (
              <PdfPage key={position + 1} doc={doc} pageNumber={position + 1} scale={scale} rotation={rotation} />
            ))}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center">
            <Spinner />
          </div>
        )}
      </div>

      {ready &&
        toolbarSlot &&
        createPortal(
          <>
            {canHighlight && (
              <PdfSearchBox
                inputRef={searchRef}
                query={search.query}
                onQueryChange={search.setQuery}
                onStep={search.step}
                matchIndex={search.matchIndex}
                matchTotal={search.matchTotal}
              />
            )}

            {canHighlight && <span aria-hidden className={dividerClass} />}

            <PdfZoomControls scale={scale} onZoom={(value) => setZoom(clampScale(value))} onFit={() => setZoom("fit")} />

            <span aria-hidden className={dividerClass} />

            <PdfPageControls
              page={page}
              pageCount={doc.numPages}
              onGoToPage={goToPage}
              onRotate={() => setRotation((current) => (current + 90) % 360)}
            />
          </>,
          toolbarSlot,
        )}
    </>
  );
}
