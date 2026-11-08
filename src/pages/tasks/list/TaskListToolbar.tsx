import { Building2, ListTodo } from "lucide-react";
import { useMemo } from "react";
import { ClearFiltersButton, FilterDropdown } from "../../../components/ui/FilterDropdown";
import { ListSortMenu } from "../../../components/ui/ListSortMenu";
import { SearchInput } from "../../../components/ui/SearchInput";
import { buildDepartmentFilterOptions } from "../../../lib/departmentFilterOptions";
import { priorityFilterDefaultIcon, priorityFilterOptions } from "../../../lib/priorityFilterOptions";
import { TASK_STATUS_FILTER_OPTIONS } from "../taskCells";
import { TASK_SORT_OPTIONS } from "./taskListModel";
import type { TaskDirectory } from "./useTaskDirectory";

/** Búsqueda, departamento, prioridad, estado y limpiar a la izquierda; el orden a la derecha. */
export function TaskListToolbar({ directory }: { directory: TaskDirectory }) {
  const { search, departmentId, priority, status } = directory.filters;
  const departmentOptions = useMemo(() => buildDepartmentFilterOptions(directory.departments), [directory.departments]);

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput
          value={search}
          onChange={directory.setSearch}
          placeholder="Buscar por título, instrucciones, asignado o cliente…"
          className="w-[280px]"
        />
        <FilterDropdown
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
          title="Seleccionar prioridad"
          aria-label="Filtrar por prioridad"
          value={priority}
          onChange={directory.setPriority}
          defaultIcon={priorityFilterDefaultIcon}
          options={priorityFilterOptions("h-3.5 w-3.5", "todos")}
        />
        <FilterDropdown
          title="Seleccionar estado"
          aria-label="Filtrar por estado"
          value={status}
          onChange={directory.setStatus}
          defaultIcon={<ListTodo className="h-3.5 w-3.5 text-zinc-500" />}
          options={TASK_STATUS_FILTER_OPTIONS}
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
  );
}
