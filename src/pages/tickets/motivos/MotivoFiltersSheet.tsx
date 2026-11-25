import { Building2, Flag } from "lucide-react";
import { PhoneFilterSheet, SheetField, SheetSortFields } from "../../../components/phone-list/PhoneFilterSheet";
import { buildDepartmentFilterOptions } from "../../../lib/departmentFilterOptions";
import { TicketFilterDropdown } from "../TicketFilterDropdown";
import { PRIORITY_FILTER_OPTIONS } from "./motivoFilterOptions";
import type { MotivoCatalog } from "./useMotivoCatalog";

/** Panel de filtros de los motivos para teléfono: departamento, prioridad y tamaño de página. */
export function MotivoFiltersSheet({ catalog, onClose }: { catalog: MotivoCatalog; onClose: () => void }) {
  const { departmentId, priority, pageSize } = catalog.filters;
  const total = catalog.data?.total;

  return (
    <PhoneFilterSheet
      eyebrow="Motivos"
      doneLabel={total === undefined ? "Listo" : `Ver ${total} ${total === 1 ? "motivo" : "motivos"}`}
      canClear={catalog.sheetActiveCount > 0}
      onClear={catalog.clearSheetFilters}
      onClose={onClose}
    >
      <SheetField label="Departamento">
        <TicketFilterDropdown
          block
          title="Seleccionar departamento"
          value={String(departmentId)}
          onChange={(next) => catalog.setDepartmentId(next === "todos" ? "todos" : Number(next))}
          options={buildDepartmentFilterOptions(catalog.departments)}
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
          value={priority}
          onChange={catalog.setPriority}
          options={PRIORITY_FILTER_OPTIONS}
          defaultIcon={<Flag className="h-4 w-4 text-zinc-500" />}
          aria-label="Filtrar por prioridad"
        />
      </SheetField>

      <SheetSortFields pageSize={pageSize} onPageSizeChange={catalog.setPageSize} noun="motivos" />
    </PhoneFilterSheet>
  );
}
