import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useState, type RefObject } from "react";
import type { Size } from "./pdfViewerModel";

/** Tamaño del visor y de la primera página (ya girada) a escala 1, lo que hace falta para ajustar la página. */
export function usePdfLayout(scrollRef: RefObject<HTMLDivElement | null>, doc: PDFDocumentProxy | null, rotation: number) {
  const [viewer, setViewer] = useState<Size>({ width: 0, height: 0 });
  const [base, setBase] = useState<Size>({ width: 0, height: 0 });

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) =>
      setViewer({ width: entry.contentRect.width, height: entry.contentRect.height }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [scrollRef]);

  useEffect(() => {
    if (!doc) return;
    let cancelled = false;

    void doc.getPage(1).then((first) => {
      if (cancelled) return;
      const { width, height } = first.getViewport({ scale: 1, rotation: (first.rotate + rotation) % 360 });
      setBase({ width, height });
    });

    return () => {
      cancelled = true;
    };
  }, [doc, rotation]);

  return { viewer, base };
}
