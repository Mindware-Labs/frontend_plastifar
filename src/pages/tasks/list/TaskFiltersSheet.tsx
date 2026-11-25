import { Building2, LayoutGrid, ListTodo, SlidersHorizontal } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { Button } from "../../../components/ui/Button";
import { Drawer } from "../../../components/ui/Drawer";
import { FilterDropdown, type FilterOption } from "../../../components/ui/FilterDropdown";
import { buildDepartmentFilterOptions } from "../../../lib/departmentFilterOptions";
import { priorityFilterDefaultIcon, priorityFilterOptions } from "../../../lib/priorityFilterOptions";
import { TASK_STATUS_FILTER_OPTIONS } from "../taskCells";
import { TASK_PAGE_SIZES, TASK_SORT_OPTIONS } from "./taskListModel";
import type { TaskDirectory } from "./useTaskDirectory";

const PAGE_SIZE_OPTIONS: FilterOption[] = TASK_PAGE_SIZES.map((size) => ({ value: String(size), label: `${size} tareas` }));

function SheetField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-faint">{label}</span>
      {children}
    </div>
  );
}

/** Panel de filtros y orden para teléfonos: cada criterio ocupa una fila entera, sin menús pegados a la barra. */
export function TaskFiltersSheet({ directory, onClose }: { directory: TaskDirectory; onClose: () => void }) {
  const { departmentId, priority, status, pageSize } = directory.filters;
  const departmentOptions = useMemo(() => buildDepartmentFilterOptions(directory.departments), [directory.departments]);
  const total = directory.data?.total;
  const doneLabel = total === undefined ? "Listo" : `Ver ${total} ${total === 1 ? "tarea" : "tareas"}`;

  return (
    <Drawer
      title="Filtros y orden"
      eyebrow="Tareas"
      size="md"
      onClose={onClose}
      footer={({ requestClose }) => (
        <>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={directory.sheetActiveCount === 0}
            onClick={directory.clearSheetFilters}
          >
            Limpiar filtros
          </Button>
          <Button type="button" size="sm" onClick={requestClose}>
            {doneLabel}
          </Button>
        </>
      )}
    >
      <div className="flex flex-col gap-4">
        <SheetField label="Departamento">
          <FilterDropdown
            block
            title="Seleccionar departamento"
            aria-label="Filtrar por departamento"
            value={departmentId}
            onChange={directory.setDepartmentId}
            searchable
            searchPlaceholder="Buscar departamento…"
            defaultIcon={<Building2 className="h-4 w-4 text-zinc-500" />}
            options={departmentOptions}
          />
        </SheetField>

        <SheetField label="Prioridad">
          <FilterDropdown
            block
            title="Seleccionar prioridad"
            aria-label="Filtrar por prioridad"
            value={priority}
            onChange={directory.setPriority}
            defaultIcon={priorityFilterDefaultIcon}
            options={priorityFilterOptions("h-3.5 w-3.5", "todos")}
          />
        </SheetField>

        <SheetField label="Estado">
          <FilterDropdown
            block
            title="Seleccionar estado"
            aria-label="Filtrar por estado"
            value={status}
            onChange={directory.setStatus}
            defaultIcon={<ListTodo className="h-4 w-4 text-zinc-500" />}
            options={TASK_STATUS_FILTER_OPTIONS}
          />
        </SheetField>

        <div className="border-t border-line pt-4">
          <SheetField label="Ordenar por">
            <FilterDropdown
              block
              title="Ordenar tareas"
              aria-label="Ordenar tareas"
              value={directory.sortValue}
              onChange={directory.changeSort}
              defaultIcon={<SlidersHorizontal className="h-4 w-4 text-zinc-500" />}
              options={TASK_SORT_OPTIONS}
            />
          </SheetField>
        </div>

        <SheetField label="Tareas por página">
          <FilterDropdown
            block
            title="Tareas por página"
            aria-label="Tareas por página"
            value={String(pageSize)}
            onChange={(next) => directory.setPageSize(Number(next))}
            defaultIcon={<LayoutGrid className="h-4 w-4 text-zinc-500" />}
            options={PAGE_SIZE_OPTIONS}
          />
        </SheetField>
      </div>
    </Drawer>
  );
}
