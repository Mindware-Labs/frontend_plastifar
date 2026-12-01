import { Building2, Factory, Layers } from "lucide-react";
import {
  ClearFiltersButton,
  DateRangeFilterDropdown,
  FilterDropdown,
  LookupFilterDropdown,
  type FilterOption,
} from "../../../components/ui/FilterDropdown";
import { SearchInput } from "../../../components/ui/SearchInput";
import { resolveClientLabel, searchClients } from "../../../lib/lookups";
import type { HcaDirectory } from "./useHcaDirectory";

interface HcaListToolbarProps {
  directory: HcaDirectory;
  plantOptions: FilterOption[];
  productLineOptions: FilterOption[];
}

/** Búsqueda, cliente, planta, línea de producto, rango de fechas y limpiar. */
export function HcaListToolbar({ directory, plantOptions, productLineOptions }: HcaListToolbarProps) {
  const { search, clientId, plantId, productLineId, from, to } = directory.filters;

  return (
    <>
      <SearchInput
        value={search}
        onChange={directory.setSearch}
        placeholder="Número, hecho, cliente, producto, responsable…"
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

      <FilterDropdown
        title="Planta"
        triggerLabel={plantId === "todas" ? "Planta" : undefined}
        aria-label="Filtrar por planta"
        options={plantOptions}
        value={plantId}
        onChange={directory.setPlantId}
        defaultIcon={<Factory className="h-3.5 w-3.5 text-faint" />}
        searchable
        searchPlaceholder="Buscar planta…"
      />

      <FilterDropdown
        title="Línea de producto"
        triggerLabel={productLineId === "todas" ? "Línea de producto" : undefined}
        aria-label="Filtrar por línea de producto"
        options={productLineOptions}
        value={productLineId}
        onChange={directory.setProductLineId}
        defaultIcon={<Layers className="h-3.5 w-3.5 text-faint" />}
        searchable
        searchPlaceholder="Buscar línea de producto…"
      />

      <DateRangeFilterDropdown
        from={from}
        to={to}
        onFromChange={directory.setFrom}
        onToChange={directory.setTo}
        placeholder="Fecha"
        aria-label="Filtrar por fecha de detección"
      />

      {(search || directory.narrowCount > 0) && <ClearFiltersButton onClick={directory.clearToolbarFilters} />}
    </>
  );
}
