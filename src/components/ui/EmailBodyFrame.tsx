import DOMPurify from "dompurify";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { foldHtmlQuotes } from "../../lib/emailQuotes";

interface EmailBodyFrameProps {
  html: string;
  title: string;
  className?: string;
  /** Ajusta la altura del marco al tamaño exacto de su contenido */
  fit?: boolean;
  /** Pliega el historial citado detrás de «Mostrar texto citado». */
  foldQuotes?: boolean;
}

const SANITIZE_OPTIONS = {
  FORBID_TAGS: ["script", "meta", "base", "form", "iframe", "object", "embed", "link"],
  ADD_ATTR: ["target"],
};

// img-src https: se queda porque las imagenes cid: llegan ya cambiadas por enlaces firmados https del bucket.
const FRAME_CSP =
  "default-src 'none'; img-src data: https:; style-src 'unsafe-inline'";

// flow-root: los márgenes del primer y último bloque quedan dentro del body y la medida no los pierde.
const FRAME_STYLE =
  "body{margin:0;padding:0;overflow:hidden;display:flow-root;font-family:system-ui,sans-serif;font-size:13.5px;line-height:1.6;color:#1B1B1D;word-break:break-word}img{max-width:100%}" +
  "details.plf-quote{margin-top:10px}" +
  "details.plf-quote>summary{display:inline-flex;cursor:pointer;list-style:none;user-select:none;font-size:11.5px;line-height:1.4;color:#6B6B70;background:#F4F4F5;border:1px solid #E4E4E7;border-radius:999px;padding:2px 10px}" +
  "details.plf-quote>summary::-webkit-details-marker{display:none}" +
  "details.plf-quote>summary:hover{color:#1B1B1D;background:#ECECEE}" +
  "details.plf-quote[open]>summary{margin-bottom:8px}" +
  "details.plf-quote[open] .plf-show,details.plf-quote:not([open]) .plf-hide{display:none}";

function buildDocument(clean: string): string {
  return (
    `<!doctype html><html><head><meta charset="utf-8">` +
    `<meta http-equiv="Content-Security-Policy" content="${FRAME_CSP}">` +
    `<base target="_blank"><style>${FRAME_STYLE}</style></head><body>${clean}</body></html>`
  );
}

/** Fallback en caso de que el iframe tarde en cargar o falle la medición */
function estimateInitialHeight(clean: string): number {
  const text = clean.replace(/<[^>]*>/g, "").trim();
  if (!text) return 32;
  const blocks = (clean.match(/<(p|br|div|li|tr|h[1-6]|blockquote)\b/gi) ?? []).length;
  // Promedio ~110 caracteres por línea en desktop
  const lines = Math.max(blocks, Math.ceil(text.length / 110), 1);
  return Math.min(800, Math.max(28, lines * 22 + 8));
}

/** Marco aislado con CSP y sandbox para renderizado seguro de HTML externo. */
export function EmailBodyFrame({ html, title, className = "", fit = false, foldQuotes = true }: EmailBodyFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  const clean = useMemo(() => {
    const sanitized = DOMPurify.sanitize(html, SANITIZE_OPTIONS);
    return foldQuotes ? foldHtmlQuotes(sanitized) : sanitized;
  }, [html, foldQuotes]);
  const srcDoc = useMemo(() => buildDocument(clean), [clean]);

  const [measuredHeight, setMeasuredHeight] = useState<number>(() =>
    fit ? estimateInitialHeight(clean) : 0
  );

  // Reestimar cuando el HTML cambie o se active `fit` (ajuste de estado durante el render)
  const estimateKey = fit ? clean : null;
  const [estimatedFor, setEstimatedFor] = useState(estimateKey);
  if (estimatedFor !== estimateKey) {
    setEstimatedFor(estimateKey);
    if (estimateKey !== null) setMeasuredHeight(estimateInitialHeight(estimateKey));
  }

  const measureHeight = useCallback(() => {
    if (!fit || !iframeRef.current) return;
    try {
      const doc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
      if (!doc || !doc.body) return;

      // Se mide el body y no el documento: el documento nunca baja de la altura del marco y no dejaría encoger al plegar.
      const actualHeight = Math.max(doc.body.scrollHeight, doc.body.offsetHeight);

      if (actualHeight > 0) {
        setMeasuredHeight(actualHeight);
      }
    } catch {
      // Si por política del navegador no se puede acceder al contentDocument, queda con la estimación.
    }
  }, [fit]);

  useEffect(() => {
    if (!fit) return;
    // Múltiples intentos tras montar para asegurar que las fuentes/imágenes se asienten
    const t1 = setTimeout(measureHeight, 50);
    const t2 = setTimeout(measureHeight, 200);
    const t3 = setTimeout(measureHeight, 600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [clean, fit, measureHeight]);

  // Abrir o cerrar la cita y las imágenes que llegan tarde cambian el alto: se vuelve a medir.
  const handleLoad = useCallback(() => {
    measureHeight();
    resizeObserverRef.current?.disconnect();
    resizeObserverRef.current = null;
    const frameWindow = iframeRef.current?.contentWindow as (Window & typeof globalThis) | null | undefined;
    const body = iframeRef.current?.contentDocument?.body;
    if (!fit || !frameWindow?.ResizeObserver || !body) return;
    resizeObserverRef.current = new frameWindow.ResizeObserver(() => measureHeight());
    resizeObserverRef.current.observe(body);
  }, [fit, measureHeight]);

  useEffect(() => () => resizeObserverRef.current?.disconnect(), []);

  return (
    <iframe
      ref={iframeRef}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="no-referrer"
      srcDoc={srcDoc}
      title={title}
      onLoad={handleLoad}
      style={fit && measuredHeight > 0 ? { height: `${measuredHeight}px` } : undefined}
      className={`w-full border-0 bg-white transition-[height] duration-150 ${className}`}
    />
  );
}
