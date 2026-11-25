import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { openOverlay } from "../../hooks/overlayStack";
import { useDialogMotion } from "../../hooks/useDialogMotion";
import { createPortal } from "../../lib/portal";
import { Button } from "../ui/Button";
import { dialogHeaderShellClass, dialogHeaderStackClass } from "../ui/dialogHeaderStyles";

interface TimelineDrawerProps {
  /** Ancho del cajón desde `sm`, p. ej. «sm:w-[620px]». */
  widthClass: string;
  onClose: () => void;
  /** Contenido de la cabecera; el título debe llevar el id recibido. */
  renderHeader: (titleId: string) => ReactNode;
  /** Clases extra del botón de cerrar de la cabecera. */
  closeButtonClassName?: string;
  /** Botones del pie antes de «Cerrar»; reciben la salida animada. */
  renderFooterActions?: (requestClose: () => void) => ReactNode;
  children: ReactNode;
}

/** Cajón lateral de historial: entra animado, se cierra con Escape o el fondo y bloquea el scroll de la página. */
export function TimelineDrawer({
  widthClass,
  onClose,
  renderHeader,
  closeButtonClassName = "",
  renderFooterActions,
  children,
}: TimelineDrawerProps) {
  const { isExiting, requestClose, scrimRef, panelRef } = useDialogMotion(onClose, { variant: "drawer" });
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const overlay = openOverlay();
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isExiting && overlay.isTop()) requestClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      overlay.close();
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isExiting, requestClose]);

  return createPortal(
    <div
      ref={scrimRef}
      inert={isExiting ? true : undefined}
      className={`fixed inset-0 z-50 flex justify-end bg-ink/45 backdrop-blur-[2px] will-change-[opacity] ${
        isExiting ? "pointer-events-none" : ""
      }`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isExiting) requestClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative flex h-full w-full flex-col bg-white shadow-[0_4px_32px_rgba(27,27,29,0.22)] ${widthClass} will-change-[transform,opacity] ${
          isExiting ? "pointer-events-none" : ""
        }`}
      >
        <div className={dialogHeaderShellClass}>
          <div className={dialogHeaderStackClass}>{renderHeader(titleId)}</div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={requestClose}
            aria-label="Cerrar el historial (Esc)"
            title="Cerrar (Esc)"
            className={`-mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-subtle outline-none transition-colors hover:bg-fill hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-red/25 ${closeButtonClassName}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {children}

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line bg-white px-4 py-3 sm:px-6">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-zinc-400 max-sm:hidden">
            <kbd className="rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600">
              Esc
            </kbd>
            <span>para cerrar</span>
          </span>
          <div className="flex items-center gap-2 max-sm:w-full max-sm:justify-end">
            {renderFooterActions?.(requestClose)}
            <Button type="button" size="sm" onClick={requestClose}>
              Cerrar
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
