import { SlidersHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useOwnNavToggle } from "../../context/mobileNav";
import { useSelectionTransition } from "../../hooks/useSelectionTransition";
import { NavToggleButton } from "../app/NavToggleButton";
import { SearchInput } from "../ui/SearchInput";
import { TableSelectionBar, type TableSelectionAction } from "../ui/TableSelectionBar";

interface PhoneListControlsProps {
  search: string;
  onSearch: (value: string) => void;
  placeholder: string;
  /** Filtros y orden activos: el contador del botón. */
  activeFilters?: number;
  /** El panel de filtros; recibe cómo cerrarse. Sin él no hay botón de filtros. */
  renderFilters?: (close: () => void) => ReactNode;
  selection: {
    count: number;
    pageState: boolean | "mixed";
    busy: boolean;
    onTogglePage: () => void;
    onClear: () => void;
    actions: TableSelectionAction[];
  };
  /** A la derecha del botón de filtros (p. ej. el alta). */
  trailing?: ReactNode;
}

/** Fila superior en teléfono: hamburguesa, búsqueda y filtros; con filas marcadas la sustituye la barra de acciones. */
export function PhoneListControls({
  search,
  onSearch,
  placeholder,
  activeFilters = 0,
  renderFilters,
  selection,
  trailing,
}: PhoneListControlsProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  // La franja global se oculta: esta fila lleva la hamburguesa y no hace falta otra encima.
  const nav = useOwnNavToggle(true);
  const transition = useSelectionTransition(selection.count > 0, selection.count, selection.pageState);

  return (
    <div className="flex items-center gap-1.5">
      <NavToggleButton
        label={nav.pending ? "Abrir el menú (hay avisos pendientes)" : "Abrir el menú"}
        onClick={nav.openNav}
        expanded={nav.open}
        controls="mobile-nav"
        pending={nav.pending}
      />

      <div className="grid min-h-10 min-w-0 flex-1">
        {transition.showTabs && (
          <div
            inert={transition.tabsExiting ? true : undefined}
            className={`col-start-1 row-start-1 flex items-center gap-2 ${
              transition.tabsExiting ? "animate-plf-tabs-out" : "animate-plf-tabs-in"
            }`}
          >
            <SearchInput
              value={search}
              onChange={onSearch}
              placeholder={placeholder}
              className="min-w-0 flex-1"
              inputClassName="max-sm:h-10 max-sm:text-base"
            />

            {renderFilters && (
              <button
                type="button"
                onClick={() => setFiltersOpen(true)}
                aria-label={activeFilters > 0 ? `Filtros y orden (${activeFilters} activos)` : "Filtros y orden"}
                title="Filtros y orden"
                className={`relative inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border bg-white shadow-2xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.97] ${
                  activeFilters > 0
                    ? "border-brand-red/40 text-brand-red"
                    : "border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:text-zinc-900"
                }`}
              >
                <SlidersHorizontal className="size-4" />
                {activeFilters > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-red px-1 font-heading text-[10.5px] font-bold leading-none tabular-nums text-white shadow-[0_1px_4px_rgba(228,0,43,0.35)]">
                    {activeFilters}
                  </span>
                )}
              </button>
            )}

            {trailing}
          </div>
        )}

        {transition.showSelection && (
          <div className="col-start-1 row-start-1 w-full" inert={transition.selectionExiting ? true : undefined}>
            <TableSelectionBar
              count={transition.shownCount}
              pageState={transition.shownPageState}
              busy={selection.busy}
              isExiting={transition.selectionExiting}
              onTogglePage={selection.onTogglePage}
              onClear={selection.onClear}
              actions={selection.actions}
              compactOnPhone
            />
          </div>
        )}
      </div>

      {filtersOpen && renderFilters?.(() => setFiltersOpen(false))}
    </div>
  );
}
