import { Building2 } from "lucide-react";
import { PhoneFilterSheet, SheetField, SheetSortFields } from "../../../components/phone-list/PhoneFilterSheet";
import { FilterDropdown, type FilterOption } from "../../../components/ui/FilterDropdown";
import { STAFF_SORT_OPTIONS } from "./staffListModel";

export interface StaffFiltersState {
  departmentId: number | "todos";
  setDepartmentParam: (value: string) => void;
  departmentOptions: FilterOption[];
  sortValue: string;
  onSortChange: (value: string) => void;
  pageSize: number;
  setPageSize: (size: number) => void;
  /** Active filters and sort; with none there is nothing to clear. */
  activeCount: number;
  onClear: () => void;
  total: number | undefined;
}

/** Phone filter and sort sheet for the staff directory. */
export function StaffFiltersSheet({ filters, onClose }: { filters: StaffFiltersState; onClose: () => void }) {
  const { total } = filters;

  return (
    <PhoneFilterSheet
      eyebrow="Personal"
      doneLabel={total === undefined ? "Listo" : `Ver ${total} ${total === 1 ? "colaborador" : "colaboradores"}`}
      canClear={filters.activeCount > 0}
      onClear={filters.onClear}
      onClose={onClose}
    >
      <SheetField label="Departamento">
        <FilterDropdown
          block
          title="Seleccionar departamento"
          aria-label="Filtrar por departamento"
          value={String(filters.departmentId)}
          onChange={filters.setDepartmentParam}
          options={filters.departmentOptions}
          defaultIcon={<Building2 className="h-4 w-4 text-zinc-500" />}
          searchable
          searchPlaceholder="Buscar departamento…"
        />
      </SheetField>

      <SheetSortFields
        sortValue={filters.sortValue}
        sortOptions={STAFF_SORT_OPTIONS}
        onSortChange={filters.onSortChange}
        pageSize={filters.pageSize}
        onPageSizeChange={filters.setPageSize}
        noun="colaboradores"
      />
    </PhoneFilterSheet>
  );
}
