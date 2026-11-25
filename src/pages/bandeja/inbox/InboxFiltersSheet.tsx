import { Mail, Paperclip } from "lucide-react";
import { PhoneFilterSheet, SheetField, SheetSortFields } from "../../../components/phone-list/PhoneFilterSheet";
import { DateRangeFilterDropdown, FilterDropdown, type FilterOption } from "../../../components/ui/FilterDropdown";
import { EMPTY_FILTERS, countActive, type AdvancedFilters } from "../filterCriteria";

const ATTACHMENT_OPTIONS: FilterOption[] = [
  { value: "todos", label: "Todos los correos", icon: <Mail className="h-4 w-4 text-zinc-500" /> },
  { value: "adjuntos", label: "Solo con adjuntos", icon: <Paperclip className="h-4 w-4 text-zinc-500" /> },
];

interface InboxFiltersSheetProps {
  folderTitle: string;
  filters: AdvancedFilters;
  onFiltersChange: (filters: AdvancedFilters) => void;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  /** Conversaciones que dejará ver el filtro, para el botón de cierre. */
  total: number | undefined;
  onClose: () => void;
}

/** Panel de filtros de la bandeja para teléfono: fecha, adjuntos y conversaciones por página. */
export function InboxFiltersSheet({
  folderTitle,
  filters,
  onFiltersChange,
  pageSize,
  onPageSizeChange,
  total,
  onClose,
}: InboxFiltersSheetProps) {
  return (
    <PhoneFilterSheet
      eyebrow={folderTitle}
      doneLabel={total === undefined ? "Listo" : `Ver ${total} ${total === 1 ? "conversación" : "conversaciones"}`}
      canClear={countActive(filters) > 0}
      onClear={() => onFiltersChange(EMPTY_FILTERS)}
      onClose={onClose}
    >
      <SheetField label="Fecha">
        <DateRangeFilterDropdown
          block
          from={filters.since}
          to={filters.until}
          onFromChange={(since) => onFiltersChange({ ...filters, since })}
          onToChange={(until) => onFiltersChange({ ...filters, until })}
          aria-label="Filtrar por fecha"
        />
      </SheetField>

      <SheetField label="Adjuntos">
        <FilterDropdown
          block
          title="Adjuntos"
          aria-label="Filtrar por adjuntos"
          value={filters.hasAttachments ? "adjuntos" : "todos"}
          onChange={(next) => onFiltersChange({ ...filters, hasAttachments: next === "adjuntos" })}
          defaultIcon={<Paperclip className="h-4 w-4 text-zinc-500" />}
          options={ATTACHMENT_OPTIONS}
        />
      </SheetField>

      <SheetSortFields pageSize={pageSize} onPageSizeChange={onPageSizeChange} noun="conversaciones" />
    </PhoneFilterSheet>
  );
}
