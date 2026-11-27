import { Building2, ListFilter, ListTodo } from "lucide-react";
import { useMemo } from "react";
import { ClearFiltersButton, FilterDropdown } from "../../../components/ui/FilterDropdown";
import { ListSortMenu } from "../../../components/ui/ListSortMenu";
import { SearchInput } from "../../../components/ui/SearchInput";
import { buildDepartmentFilterOptions } from "../../../lib/departmentFilterOptions";
import { priorityFilterDefaultIcon, priorityFilterOptions } from "../../../lib/priorityFilterOptions";
import { TASK_OPEN_STATUS_FILTER_OPTIONS } from "../taskCells";
import { TASK_SORT_OPTIONS, type TaskChipKey } from "./taskListModel";
import { taskScopeFilterOptions } from "./taskScopeFilterOptions";
import type { TaskDirectory } from "./useTaskDirectory";

/** Una sola línea: búsqueda, departamento, prioridad, estado y limpiar a la izquierda; el orden a la derecha. */
export function TaskListToolbar({ directory }: { directory: TaskDirectory }) {
  const { search, departmentId, priority, status } = directory.filters;
  const departmentOptions = useMemo(() => buildDepartmentFilterOptions(directory.departments), [directory.departments]);

  return (
    <div className="@container w-full">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <SearchInput
            value={search}
            onChange={directory.setSearch}
            placeholder="Buscar por título, ticket, asignado o cliente…"
            className="w-[17rem] min-w-[9rem] shrink"
          />
          <FilterDropdown
            fluid
            triggerLabel={departmentId === "todos" ? "Departamento" : undefined}
            title="Seleccionar departamento"
            aria-label="Filtrar por departamento"
            value={departmentId}
            onChange={directory.setDepartmentId}
            searchable
            searchPlaceholder="Buscar departamento…"
            defaultIcon={<Building2 className="h-3.5 w-3.5 text-zinc-500" />}
            options={departmentOptions}
          />
          <FilterDropdown
            fluid
            triggerLabel={priority === "todos" ? "Prioridad" : undefined}
            title="Seleccionar prioridad"
            aria-label="Filtrar por prioridad"
            value={priority}
            onChange={directory.setPriority}
            defaultIcon={priorityFilterDefaultIcon}
            options={priorityFilterOptions("h-3.5 w-3.5", "todos")}
          />
          {directory.filters.view === "activas" && (
            <FilterDropdown
              fluid
              triggerLabel={status === "todos" ? "Estado" : undefined}
              title="Seleccionar estado"
              aria-label="Filtrar por estado"
              value={status}
              onChange={directory.setStatus}
              defaultIcon={<ListTodo className="h-3.5 w-3.5 text-zinc-500" />}
              options={TASK_OPEN_STATUS_FILTER_OPTIONS}
            />
          )}
          <FilterDropdown
            fluid
            triggerLabel={directory.filters.chip === "todas" ? "Mostrar" : undefined}
            title="Mostrar"
            aria-label="Filtrar por responsable, plazo o ticket"
            value={directory.filters.chip}
            onChange={(value) => directory.selectChip(value as TaskChipKey)}
            defaultIcon={<ListFilter className="h-3.5 w-3.5 text-zinc-500" />}
            options={taskScopeFilterOptions(directory.filters.view, directory.counts)}
          />
          {(search || directory.narrowCount > 0) && <ClearFiltersButton onClick={directory.clearToolbarFilters} />}
        </div>
        <ListSortMenu
          sortValue={directory.sortValue}
          sortOptions={TASK_SORT_OPTIONS}
          onSortChange={directory.changeSort}
          menuAriaLabel="Ordenar tareas"
        />
      </div>
    </div>
  );
}
