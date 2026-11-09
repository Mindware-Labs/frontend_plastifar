import { Building2, Tag, X } from "lucide-react";
import { ListSortMenu } from "../../../components/ui/ListSortMenu";
import { SearchInput } from "../../../components/ui/SearchInput";
import { SelectBox } from "../../../components/ui/SelectBox";
import type { useSelectionTransition } from "../../../hooks/useSelectionTransition";
import { priorityFilterDefaultIcon, priorityFilterOptions } from "../../../lib/priorityFilterOptions";
import { TicketFilterDropdown, type TicketFilterOption } from "../TicketFilterDropdown";
import { TicketSelectionBar } from "../TicketSelectionBar";
import { SORT_OPTIONS } from "./ticketListModel";
import type { TicketBulkActions } from "./useTicketBulkActions";
import type { TicketListCriteria } from "./useTicketListCriteria";

interface TicketListControlsProps {
  criteria: TicketListCriteria;
  departmentOptions: TicketFilterOption[];
  topicOptions: TicketFilterOption[];
  hasVisibleRows: boolean;
  pageState: boolean | "mixed";
  onTogglePage: () => void;
  onClearSelection: () => void;
  transition: ReturnType<typeof useSelectionTransition>;
  bulk: TicketBulkActions;
}

/** Criterios de la lista en una línea; con tickets marcados la sustituye la barra de acciones en lote. */
export function TicketListControls({
  criteria,
  departmentOptions,
  topicOptions,
  hasVisibleRows,
  pageState,
  onTogglePage,
  onClearSelection,
  transition,
  bulk,
}: TicketListControlsProps) {
  const pageSelectionLabel = pageState === true ? "Quitar la selección de esta página" : null;

  return (
    <div className="mb-3.5 grid min-h-8">
      {transition.showTabs && (
        <div
          inert={transition.tabsExiting ? true : undefined}
          className={`col-start-1 row-start-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 ${
            transition.tabsExiting ? "animate-plf-tabs-out" : "animate-plf-tabs-in"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            {hasVisibleRows && (
              <div
                className="inline-flex h-8 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 shadow-2xs"
                title={pageSelectionLabel ?? "Seleccionar las tarjetas de esta página"}
              >
                <SelectBox
                  checked={pageState}
                  label={pageSelectionLabel ?? "Seleccionar toda la página"}
                  onToggle={onTogglePage}
                />
              </div>
            )}

            <SearchInput
              value={criteria.search}
              onChange={criteria.setSearch}
              placeholder="Buscar por número, asunto o cliente…"
              className="w-[260px] sm:w-[290px]"
            />
            <TicketFilterDropdown
              title="Seleccionar departamento"
              value={String(criteria.departmentId)}
              onChange={(next) => criteria.setDepartmentId(next === "todos" ? "todos" : Number(next))}
              options={departmentOptions}
              defaultIcon={<Building2 className="h-4 w-4 text-zinc-500" />}
              aria-label="Filtrar por departamento"
              searchable
              searchPlaceholder="Buscar departamento…"
            />
            <TicketFilterDropdown
              title="Seleccionar prioridad"
              value={criteria.priority}
              onChange={criteria.setPriority}
              options={priorityFilterOptions() as TicketFilterOption[]}
              defaultIcon={priorityFilterDefaultIcon}
              aria-label="Filtrar por prioridad"
            />
            <TicketFilterDropdown
              title="Seleccionar motivo"
              value={String(criteria.topicId)}
              onChange={(next) => criteria.setTopicId(next === "todos" ? "todos" : Number(next))}
              options={topicOptions}
              defaultIcon={<Tag className="h-4 w-4 text-zinc-500" />}
              aria-label="Filtrar por motivo"
              searchable
              searchPlaceholder="Buscar motivo…"
            />
            {criteria.hasActiveFilters && (
              <button
                type="button"
                onClick={criteria.clearFilters}
                title="Limpiar filtros"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-[12.5px] font-medium text-zinc-600 shadow-2xs hover:bg-zinc-50 hover:border-zinc-300 transition-all cursor-pointer active:scale-[0.98]"
              >
                <X className="h-3.5 w-3.5 text-zinc-400" />
                <span>Limpiar</span>
              </button>
            )}
          </div>

          <ListSortMenu
            sortValue={criteria.sortValue}
            sortOptions={SORT_OPTIONS}
            onSortChange={criteria.changeSort}
            menuAriaLabel="Ordenar tickets"
          />
        </div>
      )}

      {transition.showSelection && (
        <div className="col-start-1 row-start-1 w-full" inert={transition.selectionExiting ? true : undefined}>
          <TicketSelectionBar
            count={transition.shownCount}
            pageState={pageState}
            busy={bulk.bulkSubmitting}
            isExiting={transition.selectionExiting}
            onTogglePage={onTogglePage}
            onClear={onClearSelection}
            onAssign={bulk.openBulkAssign}
            onPriority={bulk.openBulkPriority}
          />
        </div>
      )}
    </div>
  );
}
