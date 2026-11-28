import { X } from "lucide-react";
import type { ReactNode } from "react";
import { SelectBox } from "./SelectBox";

export interface TableSelectionAction {
  key: string;
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}

export interface TableSelectionBarProps {
  count: number;
  pageState: boolean | "mixed";
  busy?: boolean;
  isExiting?: boolean;
  onTogglePage: () => void;
  onClear: () => void;
  actions: TableSelectionAction[];
  /** En teléfonos las acciones muestran solo su icono y la barra gana alto táctil. */
  compactOnPhone?: boolean;
}

const actionButtonClass =
  "inline-flex h-6.5 items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 " +
  "text-[12px] font-medium text-zinc-700 shadow-2xs outline-none " +
  "transition-all hover:border-zinc-300 hover:bg-zinc-50 active:scale-[0.98] " +
  "focus-visible:ring-2 focus-visible:ring-brand-red/20 disabled:cursor-not-allowed disabled:opacity-40";

/** Barra de selección de tablas: bandeja neutra sobria con pastilla de conteo y acciones táctiles. */
export function TableSelectionBar({
  count,
  pageState,
  busy = false,
  isExiting = false,
  onTogglePage,
  onClear,
  actions,
  compactOnPhone = false,
}: TableSelectionBarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Acciones sobre la selección"
      className={`${
        isExiting ? "animate-plf-selection-out pointer-events-none" : "animate-plf-selection-in"
      } flex h-8 w-full items-center rounded-lg border border-zinc-200 bg-white shadow-2xs pl-2.5 pr-1 ${
        compactOnPhone ? "max-sm:h-10" : ""
      }`}
    >
      <SelectBox
        checked={pageState}
        label={pageState === true ? "Quitar la selección de esta página" : "Seleccionar toda la página"}
        onToggle={onTogglePage}
        // Phones: the 18 px box keeps its look, an invisible 40 px hit area surrounds it.
        className={compactOnPhone ? "max-sm:relative max-sm:before:absolute max-sm:before:-inset-[11px]" : ""}
      />

      <div className="ml-2.5 flex items-center gap-1.5">
        <span className="inline-flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-[5px] bg-brand-red px-1 font-heading text-[10.5px] font-bold leading-none tabular-nums text-white">
          {count}
        </span>
        <span
          className={`text-[12.5px] font-semibold text-zinc-800 ${compactOnPhone && actions.length > 3 ? "max-sm:sr-only" : ""}`}
        >
          {count === 1 ? "seleccionado" : "seleccionados"}
        </span>
      </div>

      {/* Phones: 32 px buttons inside a 40 px bar, each with an invisible 40 px hit area; the 8 px gap keeps the areas apart. */}
      <div className={`ml-auto flex items-center gap-1.5 ${compactOnPhone ? "max-sm:gap-2" : ""}`}>
        {actions.map((action) => (
          <button
            key={action.key}
            type="button"
            disabled={busy || isExiting || action.disabled}
            onClick={action.onClick}
            title={compactOnPhone ? action.label : undefined}
            className={`${actionButtonClass} ${compactOnPhone ? "max-sm:size-8 max-sm:justify-center max-sm:px-0 max-sm:relative max-sm:before:absolute max-sm:before:-inset-1" : ""}`}
          >
            {action.icon}
            <span className={compactOnPhone ? "max-sm:sr-only" : ""}>{action.label}</span>
          </button>
        ))}

        <div className="mx-0.5 h-3.5 w-px bg-zinc-200" />

        <button
          type="button"
          disabled={isExiting}
          onClick={onClear}
          aria-label="Quitar la selección (Esc)"
          title="Quitar la selección (Esc)"
          className={`flex h-6.5 w-6.5 items-center justify-center rounded-md text-faint outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-700 focus-visible:ring-2 focus-visible:ring-brand-red/25 ${
            compactOnPhone ? "max-sm:size-8 max-sm:relative max-sm:before:absolute max-sm:before:-inset-1" : ""
          }`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
