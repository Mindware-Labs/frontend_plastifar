import { Building2, Plus, SlidersHorizontal, Tag, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { NavToggleButton } from "../../../components/app/NavToggleButton";
import { Button } from "../../../components/ui/Button";
import { ListSortMenu } from "../../../components/ui/ListSortMenu";
import { SearchInput } from "../../../components/ui/SearchInput";
import { SelectBox } from "../../../components/ui/SelectBox";
import { useOwnNavToggle } from "../../../context/mobileNav";
import type { useSelectionTransition } from "../../../hooks/useSelectionTransition";
import { priorityFilterDefaultIcon, priorityFilterOptions } from "../../../lib/priorityFilterOptions";
import { TicketFilterDropdown, type TicketFilterOption } from "../TicketFilterDropdown";
import { TicketSelectionBar } from "../TicketSelectionBar";
import { TicketFiltersSheet } from "./TicketFiltersSheet";
import { DEFAULT_SORT_VALUE, SORT_OPTIONS } from "./ticketListModel";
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
  /** Teléfono: fila superior con la hamburguesa, la búsqueda y un botón que abre el panel de filtros. */
  phone: boolean;
  /** Total con los criterios actuales, para el botón del panel de filtros. */
  resultCount: number | undefined;
  /** Solo teléfono: el alta de ticket va en esta fila, porque la cabecera se desplaza con la lista. */
  showCreate: boolean;
  onCreate: () => void;
  /** Botón de los filtros puestos por un enlace; no pinta nada si no hay. */
  appliedFilters: ReactNode;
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
  phone,
  resultCount,
  showCreate,
  onCreate,
  appliedFilters,
}: TicketListControlsProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  // En teléfono esta fila lleva la hamburguesa: la franja global se oculta y no hay fila extra.
  const nav = useOwnNavToggle(phone);
  const pageSelectionLabel = pageState === true ? "Quitar la selección de esta página" : null;

  const activeFilters = [
    criteria.departmentId !== "todos",
    criteria.priority !== "todas",
    criteria.topicId !== "todos",
    criteria.sortValue !== DEFAULT_SORT_VALUE,
  ].filter(Boolean).length;

  const selectionBar = transition.showSelection && (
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
  );

  if (phone) {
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
                value={criteria.search}
                onChange={criteria.setSearch}
                placeholder="Buscar tickets…"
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

              {appliedFilters}

              {showCreate && (
                <Button
                  type="button"
                  size="sm"
                  onClick={onCreate}
                  aria-label="Nuevo ticket"
                  title="Nuevo ticket"
                  className="!h-10 w-10 shrink-0 !px-0"
                >
                  <Plus className="size-5" strokeWidth={2.5} />
                </Button>
              )}
            </div>
          )}

          {selectionBar}
        </div>

        {filtersOpen && (
          <TicketFiltersSheet
            criteria={criteria}
            departmentOptions={departmentOptions}
            topicOptions={topicOptions}
            resultCount={resultCount}
            onClose={() => setFiltersOpen(false)}
          />
        )}
      </div>
    );
  }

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
              triggerLabel={criteria.departmentId === "todos" ? "Departamento" : undefined}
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
              triggerLabel={criteria.priority === "todas" ? "Prioridad" : undefined}
              title="Seleccionar prioridad"
              value={criteria.priority}
              onChange={criteria.setPriority}
              options={priorityFilterOptions() as TicketFilterOption[]}
              defaultIcon={priorityFilterDefaultIcon}
              aria-label="Filtrar por prioridad"
            />
            <TicketFilterDropdown
              triggerLabel={criteria.topicId === "todos" ? "Motivo" : undefined}
              title="Seleccionar motivo"
              value={String(criteria.topicId)}
              onChange={(next) => criteria.setTopicId(next === "todos" ? "todos" : Number(next))}
              options={topicOptions}
              defaultIcon={<Tag className="h-4 w-4 text-zinc-500" />}
              aria-label="Filtrar por motivo"
              searchable
              searchPlaceholder="Buscar motivo…"
            />
            {appliedFilters}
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

      {selectionBar}
    </div>
  );
}
