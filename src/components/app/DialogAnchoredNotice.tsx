import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "../../lib/portal";

export const DIALOG_SELECTOR = '[role="dialog"],[role="alertdialog"]';

/** El diálogo más reciente del documento: el que está arriba si hay varios apilados. */
export function findTopDialog(): HTMLElement | null {
  const dialogs = document.querySelectorAll<HTMLElement>(DIALOG_SELECTOR);
  return dialogs.length > 0 ? dialogs[dialogs.length - 1] : null;
}

const GAP = 10;
const EDGE = 8;

/** Coloca su contenido centrado sobre el borde superior del diálogo, sin pegarse a él ni salirse de la pantalla. */
export function DialogAnchoredNotice({
  anchor,
  onOrphan,
  children,
}: {
  anchor: HTMLElement;
  /** Se llama cuando el diálogo desaparece del documento. */
  onOrphan?: () => void;
  children: ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number; width: number } | null>(null);
  const orphanRef = useRef(onOrphan);

  useEffect(() => {
    orphanRef.current = onOrphan;
  });

  useLayoutEffect(() => {
    // El telón que centra al diálogo: si no hay hueco arriba, se le sube el margen y el diálogo cede espacio.
    const scrim = anchor.parentElement && getComputedStyle(anchor.parentElement).position === "fixed" ? anchor.parentElement : null;
    const originalPadding = scrim?.style.paddingTop ?? "";
    const originalTransition = scrim?.style.transition ?? "";
    if (scrim) scrim.style.transition = "padding-top 220ms cubic-bezier(0.22, 1, 0.36, 1)";

    function measure() {
      if (!anchor.isConnected) {
        orphanRef.current?.();
        return;
      }
      const height = boxRef.current?.offsetHeight ?? 56;
      const needed = height + GAP + EDGE;
      if (scrim) {
        const current = parseFloat(getComputedStyle(scrim).paddingTop) || 0;
        const wanted = anchor.getBoundingClientRect().top < needed ? needed : current;
        if (wanted > current + 0.5) scrim.style.paddingTop = `${Math.ceil(wanted)}px`;
      }
      const rect = anchor.getBoundingClientRect();
      const next = { left: rect.left, width: rect.width, top: Math.max(EDGE, rect.top - height - GAP) };
      setPlace((previous) =>
        previous && previous.left === next.left && previous.width === next.width && previous.top === next.top
          ? previous
          : next,
      );
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(anchor);
    // El diálogo se anima al abrirse y puede moverse sin cambiar de tamaño.
    const poll = window.setInterval(measure, 250);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.clearInterval(poll);
      window.removeEventListener("resize", measure);
      if (scrim) {
        scrim.style.paddingTop = originalPadding;
        scrim.style.transition = originalTransition;
      }
    };
  }, [anchor]);

  return createPortal(
    <div
      aria-live="assertive"
      style={place ?? { visibility: "hidden" }}
      className="pointer-events-none fixed z-[60] flex justify-center"
    >
      <div ref={boxRef} className="pointer-events-auto max-w-full">
        {children}
      </div>
    </div>,
    document.body,
  );
}
