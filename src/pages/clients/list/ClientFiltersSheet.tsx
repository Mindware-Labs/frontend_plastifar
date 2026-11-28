import { Building2, Ticket, UserCheck } from "lucide-react";
import { PhoneFilterSheet, SheetField, SheetSortFields } from "../../../components/phone-list/PhoneFilterSheet";
import { FilterDropdown, LookupFilterDropdown } from "../../../components/ui/FilterDropdown";
import { resolveStaffLabel, searchSalesRepStaff } from "../../../lib/lookups";
import { CLIENT_FOCUS_OPTIONS, CLIENT_SORT_OPTIONS, TYPE_OPTIONS } from "./clientListModel";

export interface ClientFiltersState {
  salesRepId: string;
  setSalesRepId: (value: string) => void;
  /** Name of the chosen sales rep while the lookup has not resolved it yet. */
  salesRepLabel: string | null;
  type: string;
  setType: (value: string) => void;
  focus: string;
  onFocusChange: (value: string) => void;
  sortValue: string;
  onSortChange: (value: string) => void;
  pageSize: number;
  setPageSize: (size: number) => void;
  /** Active filters and sort; with none there is nothing to clear. */
  activeCount: number;
  onClear: () => void;
  total: number | undefined;
}

/** Phone filter and sort sheet for the client directory. */
export function ClientFiltersSheet({ filters, onClose }: { filters: ClientFiltersState; onClose: () => void }) {
  const { total } = filters;

  return (
    <PhoneFilterSheet
      eyebrow="Clientes"
      doneLabel={total === undefined ? "Listo" : `Ver ${total} ${total === 1 ? "cliente" : "clientes"}`}
      canClear={filters.activeCount > 0}
      onClear={filters.onClear}
      onClose={onClose}
    >
      <SheetField label="Vendedor">
        <LookupFilterDropdown
          block
          title="Seleccionar vendedor"
          aria-label="Filtrar por vendedor"
          placeholder="Todos los vendedores"
          searchPlaceholder="Buscar vendedor…"
          defaultIcon={<UserCheck className="h-4 w-4 text-zinc-500" />}
          value={filters.salesRepId === "todos" ? "" : filters.salesRepId}
          selectedLabel={filters.salesRepId === "todos" ? null : filters.salesRepLabel}
          resolveSelectedLabel={resolveStaffLabel}
          search={searchSalesRepStaff}
          onChange={(value) => filters.setSalesRepId(value === "" ? "todos" : value)}
        />
      </SheetField>

      <SheetField label="Tipo">
        <FilterDropdown
          block
          title="Seleccionar tipo"
          aria-label="Filtrar por tipo"
          value={filters.type}
          onChange={filters.setType}
          defaultIcon={<Building2 className="h-4 w-4 text-zinc-500" />}
          options={TYPE_OPTIONS}
        />
      </SheetField>

      <SheetField label="Tickets">
        <FilterDropdown
          block
          title="Seleccionar enfoque"
          aria-label="Filtrar por tickets del cliente"
          value={filters.focus}
          onChange={filters.onFocusChange}
          defaultIcon={<Ticket className="h-4 w-4 text-zinc-500" />}
          options={CLIENT_FOCUS_OPTIONS}
        />
      </SheetField>

      <SheetSortFields
        sortValue={filters.sortValue}
        sortOptions={CLIENT_SORT_OPTIONS}
        onSortChange={filters.onSortChange}
        pageSize={filters.pageSize}
        onPageSizeChange={filters.setPageSize}
        noun="clientes"
      />
    </PhoneFilterSheet>
  );
}
