import { Building2, Tag, UserCheck } from "lucide-react";
import { PhoneFilterSheet, SheetField, SheetSortFields } from "../../../components/phone-list/PhoneFilterSheet";
import { DateRangeFilterDropdown, FilterDropdown, LookupFilterDropdown } from "../../../components/ui/FilterDropdown";
import { resolveClientLabel, resolveStaffLabel, searchClients, searchStaff } from "../../../lib/lookups";
import type { WithdrawalDirectory } from "./useWithdrawalDirectory";
import { REASON_OPTIONS, WITHDRAWAL_SORT_OPTIONS } from "./withdrawalListModel";

const searchSellers = searchStaff();

/** Panel de filtros y orden de las solicitudes de retiro para teléfono. */
export function WithdrawalFiltersSheet({ directory, onClose }: { directory: WithdrawalDirectory; onClose: () => void }) {
  const { clientId, sellerId, reason, from, to, pageSize } = directory.filters;
  const total = directory.data?.total;

  return (
    <PhoneFilterSheet
      eyebrow="Retiros"
      doneLabel={total === undefined ? "Listo" : `Ver ${total} ${total === 1 ? "solicitud" : "solicitudes"}`}
      canClear={directory.sheetActiveCount > 0}
      onClear={directory.clearSheetFilters}
      onClose={onClose}
    >
      <SheetField label="Cliente">
        <LookupFilterDropdown
          block
          title="Seleccionar cliente"
          aria-label="Filtrar por cliente"
          placeholder="Todos los clientes"
          searchPlaceholder="Buscar cliente…"
          defaultIcon={<Building2 className="h-4 w-4 text-zinc-500" />}
          value={clientId}
          onChange={directory.setClientId}
          search={searchClients}
          resolveSelectedLabel={resolveClientLabel}
        />
      </SheetField>

      <SheetField label="Registrado por">
        <LookupFilterDropdown
          block
          title="Filtrar por autor"
          aria-label="Filtrar por autor que registró"
          placeholder="Registrado por (todos)"
          searchPlaceholder="Buscar colaborador…"
          defaultIcon={<UserCheck className="h-4 w-4 text-zinc-500" />}
          value={sellerId}
          onChange={directory.setSellerId}
          search={searchSellers}
          resolveSelectedLabel={resolveStaffLabel}
        />
      </SheetField>

      <SheetField label="Motivo">
        <FilterDropdown
          block
          title="Seleccionar motivo"
          aria-label="Filtrar por motivo"
          value={reason}
          onChange={directory.setReason}
          defaultIcon={<Tag className="h-4 w-4 text-zinc-500" />}
          options={REASON_OPTIONS}
        />
      </SheetField>

      <SheetField label="Fecha">
        <DateRangeFilterDropdown
          block
          from={from}
          to={to}
          onFromChange={directory.setFrom}
          onToChange={directory.setTo}
          aria-label="Filtrar por fecha"
        />
      </SheetField>

      <SheetSortFields
        sortValue={directory.sortValue}
        sortOptions={WITHDRAWAL_SORT_OPTIONS}
        onSortChange={directory.changeSort}
        pageSize={pageSize}
        onPageSizeChange={directory.setPageSize}
        noun="solicitudes"
      />
    </PhoneFilterSheet>
  );
}
