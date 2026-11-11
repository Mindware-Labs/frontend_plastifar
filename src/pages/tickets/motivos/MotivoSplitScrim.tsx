import { X } from "lucide-react";
import { useId, type ReactNode } from "react";
import { createPortal } from "../../../lib/portal";
import { useDialogBehavior } from "../../../hooks/useDialogBehavior";
import { useDialogMotion } from "../../../hooks/useDialogMotion";

interface MotivoSplitScrimProps {
  title: string;
  eyebrow?: string;
  description?: ReactNode;
  onClose: () => void;
  isExiting?: boolean;
  onRequestClose?: () => void;
  left: ReactNode;
  right: ReactNode;
  footer?: ReactNode;
}

/** Dos paneles simétricos: motivo a la izquierda, plantilla de tarea a la derecha. */
export function MotivoSplitScrim({
  title,
  eyebrow,
  description,
  onClose,
  isExiting: externalIsExiting,
  onRequestClose: externalRequestClose,
  left,
  right,
  footer,
}: MotivoSplitScrimProps) {
  const motion = useDialogMotion(onClose, { exiting: externalIsExiting });
  const { isExiting, scrimRef, panelRef } = motion;
  const requestClose = externalRequestClose ?? motion.requestClose;
  const titleId = useId();

  useDialogBehavior(panelRef, requestClose);

  return createPortal(
    <div
      ref={scrimRef}
      inert={isExiting ? true : undefined}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8 backdrop-blur-[2px] ${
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
        className={`flex max-h-[min(100%,44rem)] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-zinc-200/90 bg-white shadow-[0_12px_36px_rgba(27,27,29,0.14)] ${
          isExiting ? "pointer-events-none" : ""
        }`}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line bg-zinc-50/80 px-6 py-4">
          <div>
            {eyebrow && (
              <p className="font-heading text-[10px] font-bold uppercase tracking-[0.1em] text-faint">{eyebrow}</p>
            )}
            <h2 id={titleId} className="font-heading text-[16px] font-bold text-ink">
              {title}
            </h2>
            {description && <div className="mt-1 text-[12px] text-subtle">{description}</div>}
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Cerrar"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-subtle hover:bg-zinc-200/60 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden p-4 lg:grid-cols-2">
          <div className="min-h-0 overflow-y-auto overscroll-contain px-2">{left}</div>
          <div className="min-h-0 flex flex-col">{right}</div>
        </div>

        {footer && (
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line bg-zinc-50/50 px-6 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
