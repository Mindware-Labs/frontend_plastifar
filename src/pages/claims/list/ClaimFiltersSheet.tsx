import { Building2, Factory, Tag } from "lucide-react";
import { PhoneFilterSheet, SheetField, SheetSortFields } from "../../../components/phone-list/PhoneFilterSheet";
import { DateRangeFilterDropdown, FilterDropdown, LookupFilterDropdown } from "../../../components/ui/FilterDropdown";
import { resolveClientLabel, searchClients } from "../../../lib/lookups";
import type { TicketTopicResponse } from "../../../types/api";
import type { Plant } from "../../../types/settings";
import { CLAIM_SORT_OPTIONS } from "./claimListModel";

export interface ClaimFiltersState {
  reason: string;
  setReason: (value: string) => void;
  plantId: string;
  setPlantId: (value: string) => void;
  clientId: string;
  setClientId: (value: string) => void;
  from: string;
  setFrom: (value: string) => void;
  to: string;
  setTo: (value: string) => void;
  sortValue: string;
  onSortChange: (value: string) => void;
  pageSize: number;
  setPageSize: (size: number) => void;
  /** Filtros y orden activos; sin ninguno no hay nada que limpiar. */
  activeCount: number;
  onClear: () => void;
  total: number | undefined;
  topics: TicketTopicResponse[];
  plants: Plant[];
}

/** Panel de filtros y orden de las reclamaciones para teléfono. */
export function ClaimFiltersSheet({ filters, onClose }: { filters: ClaimFiltersState; onClose: () => void }) {
  const { total } = filters;

  return (
    <PhoneFilterSheet
      eyebrow="Reclamaciones"
      doneLabel={total === undefined ? "Listo" : `Ver ${total} ${total === 1 ? "reclamación" : "reclamaciones"}`}
      canClear={filters.activeCount > 0}
      onClear={filters.onClear}
      onClose={onClose}
    >
      <SheetField label="Motivo">
        <FilterDropdown
          block
          title="Seleccionar motivo"
          aria-label="Filtrar por motivo del reclamo"
          value={filters.reason}
          onChange={filters.setReason}
          searchable
          searchPlaceholder="Buscar motivo…"
          defaultIcon={<Tag className="h-4 w-4 text-zinc-500" />}
          options={[
            { value: "todos", label: "Todos los motivos" },
            ...filters.topics.map((topic) => ({ value: String(topic.id), label: topic.name })),
          ]}
        />
      </SheetField>

      <SheetField label="Planta">
        <FilterDropdown
          block
          title="Seleccionar planta"
          aria-label="Filtrar por planta involucrada"
          value={filters.plantId}
          onChange={filters.setPlantId}
          searchable
          searchPlaceholder="Buscar planta…"
          defaultIcon={<Factory className="h-4 w-4 text-zinc-500" />}
          options={[
            { value: "todas", label: "Todas las plantas" },
            ...filters.plants.map((plant) => ({ value: String(plant.id), label: plant.name })),
          ]}
        />
      </SheetField>

      <SheetField label="Cliente">
        <LookupFilterDropdown
          block
          title="Seleccionar cliente"
          aria-label="Filtrar por cliente"
          placeholder="Todos los clientes"
          searchPlaceholder="Buscar cliente…"
          defaultIcon={<Building2 className="h-4 w-4 text-zinc-500" />}
          value={filters.clientId === "todos" ? "" : filters.clientId}
          onChange={(value) => filters.setClientId(value === "" ? "todos" : value)}
          search={searchClients}
          resolveSelectedLabel={resolveClientLabel}
        />
      </SheetField>

      <SheetField label="Fecha">
        <DateRangeFilterDropdown
          block
          from={filters.from}
          to={filters.to}
          onFromChange={filters.setFrom}
          onToChange={filters.setTo}
          aria-label="Filtrar por fecha"
        />
      </SheetField>

      <SheetSortFields
        sortValue={filters.sortValue}
        sortOptions={CLAIM_SORT_OPTIONS}
        onSortChange={filters.onSortChange}
        pageSize={filters.pageSize}
        onPageSizeChange={filters.setPageSize}
        noun="reclamaciones"
      />
    </PhoneFilterSheet>
  );
}
