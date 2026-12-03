import { Building2, Factory, Layers, Package } from "lucide-react";
import { PhoneFilterSheet, SheetField, SheetSortFields } from "../../../components/phone-list/PhoneFilterSheet";
import {
  DateRangeFilterDropdown,
  FilterDropdown,
  LookupFilterDropdown,
  type FilterOption,
} from "../../../components/ui/FilterDropdown";
import { resolveClientLabel, resolveProductLabel, searchClients, searchProducts } from "../../../lib/lookups";
import { HCA_SORT_OPTIONS } from "./hcaListModel";
import type { HcaDirectory } from "./useHcaDirectory";

interface HcaFiltersSheetProps {
  directory: HcaDirectory;
  plantOptions: FilterOption[];
  productLineOptions: FilterOption[];
  onClose: () => void;
}

/** Panel de filtros y orden de las HCA para teléfono. */
export function HcaFiltersSheet({ directory, plantOptions, productLineOptions, onClose }: HcaFiltersSheetProps) {
  const { clientId, productId, plantId, productLineId, from, to, pageSize } = directory.filters;
  const total = directory.data?.total;

  return (
    <PhoneFilterSheet
      eyebrow="Calidad · HCA"
      doneLabel={total === undefined ? "Listo" : `Ver ${total} HCA`}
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

      <SheetField label="Producto">
        <LookupFilterDropdown
          block
          title="Seleccionar producto"
          aria-label="Filtrar por producto"
          placeholder="Todos los productos"
          searchPlaceholder="Código o descripción…"
          defaultIcon={<Package className="h-4 w-4 text-zinc-500" />}
          value={productId === "todos" ? "" : productId}
          onChange={(value) => directory.setProductId(value === "" ? "todos" : value)}
          search={searchProducts}
          resolveSelectedLabel={resolveProductLabel}
        />
      </SheetField>

      <SheetField label="Planta">
        <FilterDropdown
          block
          title="Planta"
          aria-label="Filtrar por planta"
          options={plantOptions}
          value={plantId}
          onChange={directory.setPlantId}
          defaultIcon={<Factory className="h-4 w-4 text-zinc-500" />}
          searchable
          searchPlaceholder="Buscar planta…"
        />
      </SheetField>

      <SheetField label="Línea de producto">
        <FilterDropdown
          block
          title="Línea de producto"
          aria-label="Filtrar por línea de producto"
          options={productLineOptions}
          value={productLineId}
          onChange={directory.setProductLineId}
          defaultIcon={<Layers className="h-4 w-4 text-zinc-500" />}
          searchable
          searchPlaceholder="Buscar línea de producto…"
        />
      </SheetField>

      <SheetField label="Fecha de detección">
        <DateRangeFilterDropdown
          block
          from={from}
          to={to}
          onFromChange={directory.setFrom}
          onToChange={directory.setTo}
          aria-label="Filtrar por fecha de detección"
        />
      </SheetField>

      <SheetSortFields
        sortValue={directory.sortValue}
        sortOptions={HCA_SORT_OPTIONS}
        onSortChange={directory.changeSort}
        pageSize={pageSize}
        onPageSizeChange={directory.setPageSize}
        noun="HCA"
      />
    </PhoneFilterSheet>
  );
}
