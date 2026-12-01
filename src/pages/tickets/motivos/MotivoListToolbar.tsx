import { Building2, Flag } from "lucide-react";
import { ClearFiltersButton } from "../../../components/ui/FilterDropdown";
import { SearchInput } from "../../../components/ui/SearchInput";
import { buildDepartmentFilterOptions } from "../../../lib/departmentFilterOptions";
import { TicketFilterDropdown } from "../TicketFilterDropdown";
import { PRIORITY_FILTER_OPTIONS } from "./motivoFilterOptions";
import { hasToolbarFilters } from "./motivoListModel";
import type { MotivoCatalog } from "./useMotivoCatalog";

/** Búsqueda, departamento, prioridad y limpiar. */
export function MotivoListToolbar({ catalog }: { catalog: MotivoCatalog }) {
  const { search, departmentId, priority } = catalog.filters;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SearchInput
        value={search}
        onChange={catalog.setSearch}
        placeholder="Buscar por motivo o departamento…"
        className="w-[280px]"
      />
      <TicketFilterDropdown
        triggerLabel={departmentId === "todos" ? "Departamento" : undefined}
        title="Seleccionar departamento"
        value={String(departmentId)}
        onChange={(next) => catalog.setDepartmentId(next === "todos" ? "todos" : Number(next))}
        options={buildDepartmentFilterOptions(catalog.departments)}
        defaultIcon={<Building2 className="h-4 w-4 text-zinc-500" />}
        aria-label="Filtrar por departamento"
        searchable
        searchPlaceholder="Buscar departamento…"
      />
      <TicketFilterDropdown
        triggerLabel={priority === "todas" ? "Prioridad" : undefined}
        title="Seleccionar prioridad"
        value={priority}
        onChange={catalog.setPriority}
        options={PRIORITY_FILTER_OPTIONS}
        defaultIcon={<Flag className="h-4 w-4 text-zinc-500" />}
        aria-label="Filtrar por prioridad"
      />

      {hasToolbarFilters(catalog.filters) && <ClearFiltersButton onClick={catalog.clearToolbarFilters} />}
    </div>
  );
}
