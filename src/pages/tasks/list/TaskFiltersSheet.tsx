import { Building2, ListFilter, ListTodo } from "lucide-react";
import { useMemo } from "react";
import { PhoneFilterSheet, SheetField, SheetSortFields } from "../../../components/phone-list/PhoneFilterSheet";
import { FilterDropdown } from "../../../components/ui/FilterDropdown";
import { buildDepartmentFilterOptions } from "../../../lib/departmentFilterOptions";
import { priorityFilterDefaultIcon, priorityFilterOptions } from "../../../lib/priorityFilterOptions";
import { TASK_OPEN_STATUS_FILTER_OPTIONS } from "../taskCells";
import { TASK_PAGE_SIZES, TASK_SORT_OPTIONS, type TaskChipKey } from "./taskListModel";
import { taskScopeFilterOptions } from "./taskScopeFilterOptions";
import type { TaskDirectory } from "./useTaskDirectory";

/** Panel de filtros y orden para teléfonos: cada criterio ocupa una fila entera, sin menús pegados a la barra. */
export function TaskFiltersSheet({ directory, onClose }: { directory: TaskDirectory; onClose: () => void }) {
  const { departmentId, priority, status, pageSize } = directory.filters;
  const departmentOptions = useMemo(() => buildDepartmentFilterOptions(directory.departments), [directory.departments]);
  const total = directory.data?.total;

  return (
    <PhoneFilterSheet
      eyebrow="Tareas"
      doneLabel={total === undefined ? "Listo" : `Ver ${total} ${total === 1 ? "tarea" : "tareas"}`}
      canClear={directory.sheetActiveCount > 0}
      onClear={directory.clearSheetFilters}
      onClose={onClose}
    >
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

      {directory.filters.view === "activas" && (
        <SheetField label="Estado">
          <FilterDropdown
            block
            title="Seleccionar estado"
            aria-label="Filtrar por estado"
            value={status}
            onChange={directory.setStatus}
            defaultIcon={<ListTodo className="h-4 w-4 text-zinc-500" />}
            options={TASK_OPEN_STATUS_FILTER_OPTIONS}
          />
        </SheetField>
      )}

      <SheetField label="Mostrar">
        <FilterDropdown
          block
          title="Mostrar"
          aria-label="Filtrar por responsable, plazo o ticket"
          value={directory.filters.chip}
          onChange={(value) => directory.selectChip(value as TaskChipKey)}
          defaultIcon={<ListFilter className="h-4 w-4 text-zinc-500" />}
          options={taskScopeFilterOptions(directory.filters.view, directory.counts, "h-4 w-4")}
        />
      </SheetField>

      <SheetSortFields
        sortValue={directory.sortValue}
        sortOptions={TASK_SORT_OPTIONS}
        onSortChange={directory.changeSort}
        pageSize={pageSize}
        onPageSizeChange={directory.setPageSize}
        noun="tareas"
        pageSizes={TASK_PAGE_SIZES}
      />
    </PhoneFilterSheet>
  );
}
