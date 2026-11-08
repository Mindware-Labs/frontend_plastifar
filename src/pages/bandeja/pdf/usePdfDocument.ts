import { GlobalWorkerOptions, getDocument } from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { useEffect, useEffectEvent, useState } from "react";

GlobalWorkerOptions.workerSrc = workerSrc;

/** Carga el PDF de la URL; si el archivo no se deja leer avisa con `onUnavailable`. */
export function usePdfDocument(url: string, onUnavailable: () => void): PDFDocumentProxy | null {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const reportUnavailable = useEffectEvent(onUnavailable);

  useEffect(() => {
    let cancelled = false;
    const task = getDocument({ url });

    task.promise
      .then((loaded) => {
        if (!cancelled) setDoc(loaded);
      })
      .catch(() => {
        if (!cancelled) reportUnavailable();
      });

    return () => {
      cancelled = true;
      void task.destroy();
    };
  }, [url]);

  return doc;
}
