import { Plus, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { NavToggleButton } from "../../../components/app/NavToggleButton";
import { Button } from "../../../components/ui/Button";
import { SearchInput } from "../../../components/ui/SearchInput";
import { TableSelectionBar, type TableSelectionAction } from "../../../components/ui/TableSelectionBar";
import { useOwnNavToggle } from "../../../context/mobileNav";
import { useSelectionTransition } from "../../../hooks/useSelectionTransition";
import { TaskFiltersSheet } from "./TaskFiltersSheet";
import type { TaskDirectory } from "./useTaskDirectory";

interface TaskPhoneControlsProps {
  directory: TaskDirectory;
  selection: {
    count: number;
    pageState: boolean | "mixed";
    busy: boolean;
    onTogglePage: () => void;
    onClear: () => void;
    actions: TableSelectionAction[];
  };
  /** El alta de tarea va en esta fila, porque la cabecera se desplaza con la lista. */
  showCreate: boolean;
  onCreate: () => void;
}

/** Fila superior en teléfono: hamburguesa, búsqueda, filtros y alta; con tareas marcadas la sustituye la barra de acciones. */
export function TaskPhoneControls({ directory, selection, showCreate, onCreate }: TaskPhoneControlsProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  // La franja global se oculta: esta fila lleva la hamburguesa y no hace falta otra encima.
  const nav = useOwnNavToggle(true);
  const transition = useSelectionTransition(selection.count > 0, selection.count, selection.pageState);
  const activeFilters = directory.sheetActiveCount;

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
              value={directory.filters.search}
              onChange={directory.setSearch}
              placeholder="Buscar tareas…"
              className="min-w-0 flex-1"
              inputClassName="max-sm:h-10 max-sm:text-base"
            />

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

            {showCreate && (
              <Button
                type="button"
                size="sm"
                onClick={onCreate}
                aria-label="Nueva tarea"
                title="Nueva tarea"
                className="!h-10 w-10 shrink-0 !px-0"
              >
                <Plus className="size-5" strokeWidth={2.5} />
              </Button>
            )}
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

      {filtersOpen && <TaskFiltersSheet directory={directory} onClose={() => setFiltersOpen(false)} />}
    </div>
  );
}
