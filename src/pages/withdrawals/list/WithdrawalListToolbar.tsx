import { Building2, Tag, UserCheck } from "lucide-react";
import {
  ClearFiltersButton,
  DateRangeFilterDropdown,
  FilterDropdown,
  LookupFilterDropdown,
} from "../../../components/ui/FilterDropdown";
import { SearchInput } from "../../../components/ui/SearchInput";
import { resolveClientLabel, resolveStaffLabel, searchClients, searchStaff } from "../../../lib/lookups";
import { REASON_OPTIONS } from "./withdrawalListModel";
import type { WithdrawalDirectory } from "./useWithdrawalDirectory";

const searchSellers = searchStaff();

/** Búsqueda, cliente, autor, motivo, rango de fechas y limpiar. */
export function WithdrawalListToolbar({ directory }: { directory: WithdrawalDirectory }) {
  const { search, clientId, sellerId, reason, from, to } = directory.filters;

  return (
    <>
      <SearchInput
        value={search}
        onChange={directory.setSearch}
        placeholder="Número, ticket, cliente o producto…"
        className="w-full sm:w-[300px]"
      />

      <LookupFilterDropdown
        title="Seleccionar cliente"
        aria-label="Filtrar por cliente"
        placeholder="Todos los clientes"
        searchPlaceholder="Buscar cliente…"
        defaultIcon={<Building2 className="h-3.5 w-3.5 text-zinc-500" />}
        value={clientId}
        onChange={directory.setClientId}
        search={searchClients}
        resolveSelectedLabel={resolveClientLabel}
      />

      <LookupFilterDropdown
        title="Filtrar por autor"
        aria-label="Filtrar por autor que registró"
        placeholder="Registrado por (todos)"
        searchPlaceholder="Buscar colaborador…"
        defaultIcon={<UserCheck className="h-3.5 w-3.5 text-zinc-500" />}
        value={sellerId}
        onChange={directory.setSellerId}
        search={searchSellers}
        resolveSelectedLabel={resolveStaffLabel}
      />

      <FilterDropdown
        title="Seleccionar motivo"
        aria-label="Filtrar por motivo"
        value={reason}
        onChange={directory.setReason}
        defaultIcon={<Tag className="h-3.5 w-3.5 text-zinc-500" />}
        options={REASON_OPTIONS}
      />

      <DateRangeFilterDropdown
        from={from}
        to={to}
        onFromChange={directory.setFrom}
        onToChange={directory.setTo}
        aria-label="Filtrar por fecha"
      />

      {(search || directory.narrowCount > 0) && <ClearFiltersButton onClick={directory.clearFilters} />}
    </>
  );
}
