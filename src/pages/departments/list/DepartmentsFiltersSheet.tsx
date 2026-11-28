import { Building, Users } from "lucide-react";
import { PhoneFilterSheet, SheetField, SheetSortFields } from "../../../components/phone-list/PhoneFilterSheet";
import { FilterDropdown, type FilterOption } from "../../../components/ui/FilterDropdown";
import { DEPARTMENT_TYPE_OPTIONS } from "./departmentListOptions";
import type { TypeKey } from "./departmentListModel";

export interface DepartmentsFiltersState {
  typeChip: TypeKey;
  onTypeChange: (typeChip: TypeKey) => void;
  selectedSedeId: string;
  onSedeChange: (sedeId: string) => void;
  sedeOptions: FilterOption[];
  pageSize: number;
  setPageSize: (size: number) => void;
  /** Active sheet filters; with none there is nothing to clear. */
  activeCount: number;
  onClear: () => void;
  total: number | undefined;
}

/** Phone filters sheet for departments: type, sede and page size. */
export function DepartmentsFiltersSheet({ filters, onClose }: { filters: DepartmentsFiltersState; onClose: () => void }) {
  const { total } = filters;

  return (
    <PhoneFilterSheet
      eyebrow="Departamentos"
      doneLabel={total === undefined ? "Listo" : `Ver ${total} ${total === 1 ? "departamento" : "departamentos"}`}
      canClear={filters.activeCount > 0}
      onClear={filters.onClear}
      onClose={onClose}
    >
      <SheetField label="Tipo">
        <FilterDropdown
          block
          title="Seleccionar tipo"
          aria-label="Filtrar por tipo de departamento"
          value={filters.typeChip}
          onChange={(next) => filters.onTypeChange(next as TypeKey)}
          defaultIcon={<Users className="h-4 w-4 text-faint" />}
          options={DEPARTMENT_TYPE_OPTIONS}
        />
      </SheetField>

      <SheetField label="Sede">
        <FilterDropdown
          block
          title="Seleccionar sede"
          aria-label="Filtrar por sede"
          value={filters.selectedSedeId}
          onChange={filters.onSedeChange}
          defaultIcon={<Building className="h-4 w-4 text-faint" />}
          options={filters.sedeOptions}
          searchable
          searchPlaceholder="Buscar sede…"
        />
      </SheetField>

      <SheetSortFields pageSize={filters.pageSize} onPageSizeChange={filters.setPageSize} noun="departamentos" />
    </PhoneFilterSheet>
  );
}
