import { TextLayer } from "pdfjs-dist";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { useEffect, useRef } from "react";

interface PdfPageProps {
  doc: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  rotation: number;
}

/** Una página dibujada en lienzo con su capa de texto encima, para seleccionar y buscar. */
export function PdfPage({ doc, pageNumber, scale, rotation }: PdfPageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let task: RenderTask | null = null;
    let textLayer: TextLayer | null = null;

    void doc.getPage(pageNumber).then((page) => {
      const canvas = canvasRef.current;
      const textContainer = textRef.current;
      if (cancelled || !canvas || !textContainer) return;

      const spin = (page.rotate + rotation) % 360;
      const viewport = page.getViewport({ scale, rotation: spin });

      // El lienzo se dibuja a la densidad real de la pantalla y se muestra en píxeles CSS.
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.floor(viewport.width * ratio);
      canvas.height = Math.floor(viewport.height * ratio);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      task = page.render({
        canvas,
        viewport: page.getViewport({ scale: scale * ratio, rotation: spin }),
      });
      task.promise.catch(() => undefined);

      // Los renglones se posicionan en píxeles CSS: la capa lee la escala de esta variable.
      textContainer.replaceChildren();
      textContainer.style.setProperty("--total-scale-factor", String(scale));

      textLayer = new TextLayer({
        textContentSource: page.streamTextContent(),
        container: textContainer,
        viewport,
      });
      textLayer.render().catch(() => undefined);
    });

    return () => {
      cancelled = true;
      task?.cancel();
      textLayer?.cancel();
    };
  }, [doc, pageNumber, scale, rotation]);

  return (
    <div data-page={pageNumber} className="relative shadow-[0_2px_10px_-4px_rgba(27,27,29,0.35)]">
      <canvas ref={canvasRef} className="block bg-white" />
      <div ref={textRef} className="textLayer" />
    </div>
  );
}
