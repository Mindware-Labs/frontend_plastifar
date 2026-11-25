import { Building2 } from "lucide-react";
import { PhoneFilterSheet, SheetField, SheetSortFields } from "../../../components/phone-list/PhoneFilterSheet";
import { DateRangeFilterDropdown, LookupFilterDropdown } from "../../../components/ui/FilterDropdown";
import { resolveClientLabel, searchClients } from "../../../lib/lookups";
import { DISCREPANCY_SORT_OPTIONS } from "./discrepancyListModel";
import type { DiscrepancyDirectory } from "./useDiscrepancyDirectory";

/** Panel de filtros y orden de las investigaciones de discrepancia para teléfono. */
export function DiscrepancyFiltersSheet({ directory, onClose }: { directory: DiscrepancyDirectory; onClose: () => void }) {
  const { clientId, from, to, pageSize } = directory.filters;
  const total = directory.data?.total;

  return (
    <PhoneFilterSheet
      eyebrow="Discrepancias"
      doneLabel={total === undefined ? "Listo" : `Ver ${total} ${total === 1 ? "investigación" : "investigaciones"}`}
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
          value={clientId === "todos" ? "" : clientId}
          onChange={(value) => directory.setClientId(value === "" ? "todos" : value)}
          search={searchClients}
          resolveSelectedLabel={resolveClientLabel}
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
        sortOptions={DISCREPANCY_SORT_OPTIONS}
        onSortChange={directory.changeSort}
        pageSize={pageSize}
        onPageSizeChange={directory.setPageSize}
        noun="investigaciones"
      />
    </PhoneFilterSheet>
  );
}
