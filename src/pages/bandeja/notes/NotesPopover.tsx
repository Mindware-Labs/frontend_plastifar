import { Plus, StickyNote, X } from "lucide-react";
import type { ReactNode, Ref } from "react";

interface NotesPopoverProps {
  ref: Ref<HTMLDivElement>;
  exiting: boolean;
  /** Distancia desde el borde derecho hasta el centro de la tarjeta, origen de la animación. */
  originX: number;
  count: number;
  /** Oculta «Agregar» mientras el formulario está abierto. */
  canAdd: boolean;
  onAdd: () => void;
  onClose: () => void;
  children: ReactNode;
}

/** Panel desplegado bajo la tarjeta: cabecera con el total, agregar y cerrar; el hilo y el creador van dentro. */
export function NotesPopover({ ref, exiting, originX, count, canAdd, onAdd, onClose, children }: NotesPopoverProps) {
  return (
    <div
      ref={ref}
      aria-hidden={exiting}
      style={{ transformOrigin: `calc(100% - ${originX}px) top` }}
      className={`absolute right-0 top-full z-50 mt-1.5 w-[340px] sm:w-[400px] max-sm:left-0 max-sm:w-auto rounded-lg border
            border-zinc-200/90 bg-white p-3 shadow-[0_10px_28px_-6px_rgba(0,0,0,0.12),0_2px_8px_-2px_rgba(0,0,0,0.04)]
            ${exiting ? "pointer-events-none" : ""}`}
    >
      <div data-motion-item className="mb-2.5 flex items-center justify-between border-b border-zinc-100 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex size-5.5 shrink-0 items-center justify-center rounded-md bg-amber-100/90 text-amber-700 shadow-2xs">
            <StickyNote className="h-3 w-3" />
          </div>
          <span className="font-heading text-[11px] font-bold uppercase tracking-wider text-zinc-900">
            Notas internas ({count})
          </span>
        </div>

        <div className="flex items-center gap-1">
          {canAdd && (
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 py-0.5 font-heading text-[10.5px] font-bold uppercase max-sm:h-9 max-sm:px-3 max-sm:text-[11px]
                    tracking-wider text-zinc-700 shadow-2xs transition-all hover:bg-zinc-50 hover:border-zinc-300"
            >
              <Plus className="h-2.5 w-2.5" />
              Agregar
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar notas"
            className="flex size-5 items-center justify-center rounded-md text-zinc-400 transition-colors max-sm:size-9
                  hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-3 w-3 max-sm:size-4" />
          </button>
        </div>
      </div>

      {children}
    </div>
  );
}
