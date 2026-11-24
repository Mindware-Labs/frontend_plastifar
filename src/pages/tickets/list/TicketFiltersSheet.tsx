import { Building2, LayoutGrid, SlidersHorizontal, Tag } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../components/ui/Button";
import { Drawer } from "../../../components/ui/Drawer";
import { priorityFilterDefaultIcon, priorityFilterOptions } from "../../../lib/priorityFilterOptions";
import { TicketFilterDropdown, type TicketFilterOption } from "../TicketFilterDropdown";
import { CARD_PAGE_SIZES, SORT_OPTIONS } from "./ticketListModel";
import type { TicketListCriteria } from "./useTicketListCriteria";

interface TicketFiltersSheetProps {
  criteria: TicketListCriteria;
  departmentOptions: TicketFilterOption[];
  topicOptions: TicketFilterOption[];
  /** Total que devuelve la lista con los criterios actuales; sin dato aún, el botón dice «Listo». */
  resultCount: number | undefined;
  onClose: () => void;
}

const PAGE_SIZE_OPTIONS: TicketFilterOption[] = CARD_PAGE_SIZES.map((size) => ({
  value: String(size),
  label: `${size} tarjetas`,
}));

function SheetField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-faint">{label}</span>
      {children}
    </div>
  );
}

/** Panel de filtros y orden para teléfonos: cada criterio ocupa una fila entera, sin menús pegados a la barra. */
export function TicketFiltersSheet({ criteria, departmentOptions, topicOptions, resultCount, onClose }: TicketFiltersSheetProps) {
  const doneLabel =
    resultCount === undefined ? "Listo" : `Ver ${resultCount} ${resultCount === 1 ? "ticket" : "tickets"}`;

  return (
    <Drawer
      title="Filtros y orden"
      eyebrow="Tickets"
      size="md"
      onClose={onClose}
      footer={({ requestClose }) => (
        <>
          <Button type="button" variant="secondary" size="sm" disabled={!criteria.hasActiveFilters} onClick={criteria.clearFilters}>
            Limpiar filtros
          </Button>
          <Button type="button" size="sm" onClick={requestClose}>
            {doneLabel}
          </Button>
        </>
      )}
    >
      <div className="flex flex-col gap-4">
        <SheetField label="Departamento">
          <TicketFilterDropdown
            block
            title="Seleccionar departamento"
            value={String(criteria.departmentId)}
            onChange={(next) => criteria.setDepartmentId(next === "todos" ? "todos" : Number(next))}
            options={departmentOptions}
            defaultIcon={<Building2 className="h-4 w-4 text-zinc-500" />}
            aria-label="Filtrar por departamento"
            searchable
            searchPlaceholder="Buscar departamento…"
          />
        </SheetField>

        <SheetField label="Prioridad">
          <TicketFilterDropdown
            block
            title="Seleccionar prioridad"
            value={criteria.priority}
            onChange={criteria.setPriority}
            options={priorityFilterOptions() as TicketFilterOption[]}
            defaultIcon={priorityFilterDefaultIcon}
            aria-label="Filtrar por prioridad"
          />
        </SheetField>

        <SheetField label="Motivo">
          <TicketFilterDropdown
            block
            title="Seleccionar motivo"
            value={String(criteria.topicId)}
            onChange={(next) => criteria.setTopicId(next === "todos" ? "todos" : Number(next))}
            options={topicOptions}
            defaultIcon={<Tag className="h-4 w-4 text-zinc-500" />}
            aria-label="Filtrar por motivo"
            searchable
            searchPlaceholder="Buscar motivo…"
          />
        </SheetField>

        <div className="border-t border-line pt-4">
          <SheetField label="Ordenar por">
            <TicketFilterDropdown
              block
              title="Ordenar tickets"
              value={criteria.sortValue}
              onChange={criteria.changeSort}
              options={SORT_OPTIONS}
              defaultIcon={<SlidersHorizontal className="h-4 w-4 text-zinc-500" />}
              aria-label="Ordenar tickets"
            />
          </SheetField>
        </div>

        <SheetField label="Tarjetas por página">
          <TicketFilterDropdown
            block
            title="Tarjetas por página"
            value={String(criteria.pageSize)}
            onChange={(next) => criteria.setPageSize(Number(next))}
            options={PAGE_SIZE_OPTIONS}
            defaultIcon={<LayoutGrid className="h-4 w-4 text-zinc-500" />}
            aria-label="Tarjetas por página"
          />
        </SheetField>
      </div>
    </Drawer>
  );
}
