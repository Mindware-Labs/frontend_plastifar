import { X } from "lucide-react";
import { SearchInput } from "../../../components/ui/SearchInput";
import { countActive, type AdvancedFilters } from "../filterCriteria";
import { FilterButton, FilterChips } from "../SearchFilters";

interface InboxListToolbarProps {
  search: string;
  onSearchChange: (search: string) => void;
  filters: AdvancedFilters;
  onFiltersChange: (filters: AdvancedFilters) => void;
  onClear: () => void;
}

/** Búsqueda por remitente o asunto y filtros avanzados, con sus chips debajo. */
export function InboxListToolbar({ search, onSearchChange, filters, onFiltersChange, onClear }: InboxListToolbarProps) {
  return (
    <div className="flex shrink-0 flex-col gap-2.5 px-3.5 pt-3 pb-2.5">
      <div className="flex items-center gap-2">
        <SearchInput
          value={search}
          onChange={onSearchChange}
          placeholder="Buscar por remitente o asunto…"
          className="min-w-0 flex-1"
        />
        <FilterButton value={filters} onChange={onFiltersChange} />
        {(search || countActive(filters) > 0) && (
          <button
            type="button"
            onClick={onClear}
            title="Limpiar búsqueda y filtros"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 text-[12px] font-medium text-zinc-600 shadow-2xs hover:bg-zinc-50 hover:border-zinc-300 transition-all cursor-pointer active:scale-[0.98]"
          >
            <X className="h-3.5 w-3.5 text-zinc-400" />
            <span>Limpiar</span>
          </button>
        )}
      </div>
      <FilterChips value={filters} onChange={onFiltersChange} />
    </div>
  );
}
