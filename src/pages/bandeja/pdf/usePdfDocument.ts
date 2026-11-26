import { GlobalWorkerOptions, getDocument } from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";
import workerSrc from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { useEffect, useEffectEvent, useState } from "react";

GlobalWorkerOptions.workerSrc = workerSrc;

// Carpetas que publica vite-pdfjs-assets; sin ellas las páginas escaneadas salen en blanco.
const assets = new URL("/pdfjs/", window.location.origin).href;
const assetUrls = {
  wasmUrl: `${assets}wasm/`,
  cMapUrl: `${assets}cmaps/`,
  standardFontDataUrl: `${assets}standard_fonts/`,
  iccUrl: `${assets}iccs/`,
};

/** Carga el PDF de la URL; si el archivo no se deja leer avisa con `onUnavailable`. */
export function usePdfDocument(url: string, onUnavailable: () => void): PDFDocumentProxy | null {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const reportUnavailable = useEffectEvent(onUnavailable);

  useEffect(() => {
    let cancelled = false;
    // El bucket (S3 compatible, Railway) firma la URL para una sola descarga completa: pedir
    // rangos o un flujo por partes contra ella falla donde un GET simple funciona.
    const task = getDocument({ url, disableRange: true, disableStream: true, ...assetUrls });

    task.promise
      .then((loaded) => {
        if (!cancelled) setDoc(loaded);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("No se pudo cargar el adjunto con el visor propio; se usa el del navegador.", err);
        reportUnavailable();
      });

    return () => {
      cancelled = true;
      void task.destroy();
    };
  }, [url]);

  return doc;
}
