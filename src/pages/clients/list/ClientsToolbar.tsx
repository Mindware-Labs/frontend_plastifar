import { Building2, UserCheck } from "lucide-react";
import { ClearFiltersButton, FilterDropdown, LookupFilterDropdown } from "../../../components/ui/FilterDropdown";
import { SearchInput } from "../../../components/ui/SearchInput";
import { resolveStaffLabel, searchSalesRepStaff } from "../../../lib/lookups";
import { ClientViewMenu } from "../ClientViewMenu";
import { CLIENT_FOCUS_OPTIONS, CLIENT_SORT_OPTIONS, TYPE_OPTIONS } from "./clientListModel";
import type { ClientDirectory } from "./useClientDirectory";
import { useCurrentRegion } from "../../../hooks/useCurrentRegion";

interface ClientsToolbarProps {
  directory: ClientDirectory;
  /** Nombre del vendedor elegido mientras no se resuelve por la búsqueda. */
  salesRepLabel: (id: number) => string | null;
}

/** Búsqueda, vendedor, tipo, limpiar y el menú de orden y enfoque. */
export function ClientsToolbar({ directory, salesRepLabel }: ClientsToolbarProps) {
  const { taxIdLabel } = useCurrentRegion();
  const { search, salesRepId, type } = directory;

  return (
    <div className="flex w-full flex-wrap items-center gap-2">
      <SearchInput
        value={search}
        onChange={directory.setSearch}
        placeholder={`Buscar por nombre, código, ${taxIdLabel} o contacto…`}
        className="w-full sm:w-[260px]"
      />

      <LookupFilterDropdown
        title="Seleccionar vendedor"
        aria-label="Filtrar por vendedor"
        placeholder="Todos los vendedores"
        triggerLabel="Vendedor"
        searchPlaceholder="Buscar vendedor…"
        defaultIcon={<UserCheck className="h-3.5 w-3.5 text-subtle" />}
        value={salesRepId === "todos" ? "" : salesRepId}
        selectedLabel={salesRepId === "todos" ? null : salesRepLabel(Number(salesRepId))}
        resolveSelectedLabel={resolveStaffLabel}
        search={searchSalesRepStaff}
        onChange={(value) => directory.setSalesRepId(value === "" ? "todos" : value)}
      />

      <FilterDropdown
        triggerLabel={type === "todos" ? "Tipo" : undefined}
        title="Seleccionar tipo"
        aria-label="Filtrar por tipo"
        value={type}
        onChange={directory.setType}
        defaultIcon={<Building2 className="h-3.5 w-3.5 text-subtle" />}
        options={TYPE_OPTIONS}
      />

      {directory.hasToolbarFilters && <ClearFiltersButton onClick={directory.clearToolbarFilters} />}

      <div className="ml-auto">
        <ClientViewMenu
          sortValue={directory.sortValue}
          focusValue={directory.focus}
          sortOptions={CLIENT_SORT_OPTIONS}
          focusOptions={CLIENT_FOCUS_OPTIONS}
          onSortChange={directory.changeSort}
          onFocusChange={directory.changeFocus}
        />
      </div>
    </div>
  );
}
