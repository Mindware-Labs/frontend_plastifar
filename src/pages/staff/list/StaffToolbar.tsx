import { Building2 } from "lucide-react";
import { ClearFiltersButton, FilterDropdown, type FilterOption } from "../../../components/ui/FilterDropdown";
import { SearchInput } from "../../../components/ui/SearchInput";
import type { StaffDirectory } from "./useStaffDirectory";

/** Búsqueda por nombre o correo, filtro de departamento y limpiar. */
export function StaffToolbar({ directory, departmentOptions }: { directory: StaffDirectory; departmentOptions: FilterOption[] }) {
  const { search, departmentId } = directory;

  return (
    <>
      <SearchInput
        value={search}
        onChange={directory.setSearch}
        placeholder="Buscar por nombre o correo…"
        className="w-full sm:w-[240px]"
      />

      <FilterDropdown
        triggerLabel={departmentId === "todos" ? "Departamento" : undefined}
        title="Seleccionar departamento"
        aria-label="Filtrar por departamento"
        value={String(departmentId)}
        onChange={directory.setDepartmentParam}
        options={departmentOptions}
        defaultIcon={<Building2 className="h-4 w-4 text-faint" />}
        searchable
        searchPlaceholder="Buscar departamento…"
      />

      {(search || departmentId !== "todos") && <ClearFiltersButton onClick={directory.clearToolbarFilters} />}
    </>
  );
}
