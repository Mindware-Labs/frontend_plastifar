import { Building2 } from "lucide-react";
import { ClearFiltersButton, DateRangeFilterDropdown, LookupFilterDropdown } from "../../../components/ui/FilterDropdown";
import { SearchInput } from "../../../components/ui/SearchInput";
import { resolveClientLabel, searchClients } from "../../../lib/lookups";
import type { DiscrepancyDirectory } from "./useDiscrepancyDirectory";

/** Búsqueda, cliente, rango de fechas y limpiar. */
export function DiscrepancyListToolbar({ directory }: { directory: DiscrepancyDirectory }) {
  const { search, clientId, from, to } = directory.filters;

  return (
    <>
      <SearchInput
        value={search}
        onChange={directory.setSearch}
        placeholder="Número, ticket, cliente, factura o producto…"
        className="w-full sm:w-[300px]"
      />

      <LookupFilterDropdown
        title="Seleccionar cliente"
        aria-label="Filtrar por cliente"
        placeholder="Todos los clientes"
        triggerLabel="Cliente"
        searchPlaceholder="Buscar cliente…"
        defaultIcon={<Building2 className="h-3.5 w-3.5 text-faint" />}
        value={clientId === "todos" ? "" : clientId}
        onChange={(value) => directory.setClientId(value === "" ? "todos" : value)}
        search={searchClients}
        resolveSelectedLabel={resolveClientLabel}
      />

      <DateRangeFilterDropdown
        from={from}
        to={to}
        onFromChange={directory.setFrom}
        onToChange={directory.setTo}
        placeholder="Fecha"
        aria-label="Filtrar por fecha"
      />

      {(search || directory.narrowCount > 0) && <ClearFiltersButton onClick={directory.clearFilters} />}
    </>
  );
}
