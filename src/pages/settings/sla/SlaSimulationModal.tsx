import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";

const SIM_PANEL_WIDTH = 320;
const SIM_PANEL_GAP = 16;

export function SlaSimulationModal({
  anchorRef,
  onClose,
  children,
}: {
  anchorRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const anchor = anchorRef.current;
      const panel = panelRef.current;
      if (!anchor || !panel) return;

      const anchorRect = anchor.getBoundingClientRect();
      const hostDialog = anchor.closest('[role="dialog"]');
      const hostRect = hostDialog?.getBoundingClientRect();
      const panelHeight = panel.getBoundingClientRect().height;
      if (panelHeight <= 0) return;

      const anchorCenterY = anchorRect.top + anchorRect.height / 2;
      const margin = 16;
      let top = anchorCenterY - panelHeight / 2;
      top = Math.min(Math.max(top, margin), window.innerHeight - panelHeight - margin);

      const preferredLeft = (hostRect?.right ?? anchorRect.right) + SIM_PANEL_GAP;
      const maxLeft = window.innerWidth - SIM_PANEL_WIDTH - margin;
      const left = Math.min(Math.max(preferredLeft, margin), maxLeft);

      setCoords({ top, left });
    };

    measure();
    const raf1 = requestAnimationFrame(measure);
    const raf2 = requestAnimationFrame(() => requestAnimationFrame(measure));

    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => measure()) : null;
    if (anchorRef.current) resizeObserver?.observe(anchorRef.current);
    if (panelRef.current) resizeObserver?.observe(panelRef.current);

    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [anchorRef]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[60] pointer-events-none">
      <button
        type="button"
        aria-label="Cerrar simulación"
        className="absolute inset-0 bg-black/20 pointer-events-auto cursor-default"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        className="pointer-events-auto fixed w-[min(100vw-2rem,320px)] overflow-hidden rounded-xl border border-zinc-200/90 bg-white shadow-[0_12px_36px_rgba(27,27,29,0.18)] transition-opacity duration-150"
        style={{
          left: coords?.left ?? -9999,
          top: coords?.top ?? -9999,
          opacity: coords ? 1 : 0,
        }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="animate-plf-side-panel-in p-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
