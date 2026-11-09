import { Ban, Building, CheckCircle2, Lock, Trash2, Users } from "lucide-react";
import { ClearFiltersButton, FilterDropdown, type FilterOption } from "../../../components/ui/FilterDropdown";
import { SearchInput } from "../../../components/ui/SearchInput";
import { TableSelectionBar } from "../../../components/ui/TableSelectionBar";
import type { ChipKey, TypeKey } from "./departmentListModel";

interface DepartmentsToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  chip: ChipKey;
  typeChip: TypeKey;
  onTypeChange: (typeChip: TypeKey) => void;
  selectedSedeId: string;
  onSedeChange: (sedeId: string) => void;
  sedeOptions: FilterOption[];
  onClearFilters: () => void;
  selectedCount: number;
  pageState: boolean | "mixed";
  bulkBusy: boolean;
  onTogglePage: () => void;
  onClearSelection: () => void;
  onBulkActivate: () => void;
  onBulkDeactivate: () => void;
  onBulkSede: () => void;
  onBulkDelete: () => void;
}

/** Búsqueda y filtros, o la barra de acciones en lote cuando hay selección. */
export function DepartmentsToolbar({
  search,
  onSearchChange,
  chip,
  typeChip,
  onTypeChange,
  selectedSedeId,
  onSedeChange,
  sedeOptions,
  onClearFilters,
  selectedCount,
  pageState,
  bulkBusy,
  onTogglePage,
  onClearSelection,
  onBulkActivate,
  onBulkDeactivate,
  onBulkSede,
  onBulkDelete,
}: DepartmentsToolbarProps) {
  return (
    <div className="grid w-full">
      {selectedCount > 0 ? (
        <div className="col-start-1 row-start-1 w-full">
          <TableSelectionBar
            count={selectedCount}
            pageState={pageState}
            busy={bulkBusy}
            onTogglePage={onTogglePage}
            onClear={onClearSelection}
            actions={[
              {
                key: "activate",
                label: "Activar",
                icon: <CheckCircle2 aria-hidden className="h-3.5 w-3.5 text-emerald-600" />,
                onClick: onBulkActivate,
              },
              {
                key: "deactivate",
                label: "Desactivar",
                icon: <Ban aria-hidden className="h-3.5 w-3.5 text-amber-600" />,
                onClick: onBulkDeactivate,
              },
              {
                key: "sede",
                label: "Cambiar sede",
                icon: <Building aria-hidden className="h-3.5 w-3.5 text-zinc-500" />,
                onClick: onBulkSede,
              },
              {
                key: "delete",
                label: "Eliminar",
                icon: <Trash2 aria-hidden className="h-3.5 w-3.5 text-rose-600" />,
                onClick: onBulkDelete,
              },
            ]}
          />
        </div>
      ) : (
        <div className="col-start-1 row-start-1 flex flex-wrap items-center gap-2">
          <SearchInput
            value={search}
            onChange={onSearchChange}
            placeholder="Buscar por departamento, sede o correo…"
            className="w-full sm:w-[280px]"
          />
          <FilterDropdown
            title="Seleccionar tipo"
            aria-label="Filtrar por tipo de departamento"
            value={typeChip}
            onChange={(next) => onTypeChange(next as TypeKey)}
            defaultIcon={<Users className="h-3.5 w-3.5 text-zinc-500" />}
            options={[
              { value: "todos", label: "Todos los tipos", icon: <Users className="h-4 w-4 text-zinc-500" /> },
              { value: "Publico", label: "Públicos", icon: <Users className="h-4 w-4 text-blue-600" /> },
              { value: "Privado", label: "Privados", icon: <Lock className="h-4 w-4 text-amber-600" /> },
            ]}
          />
          <FilterDropdown
            title="Seleccionar sede"
            aria-label="Filtrar por sede"
            value={selectedSedeId}
            onChange={(next) => onSedeChange(next)}
            defaultIcon={<Building className="h-3.5 w-3.5 text-zinc-500" />}
            options={sedeOptions}
            searchable
            searchPlaceholder="Buscar sede…"
          />
          {(search || typeChip !== "todos" || chip !== "todos" || selectedSedeId !== "todas") && (
            <ClearFiltersButton onClick={onClearFilters} />
          )}
        </div>
      )}
    </div>
  );
}
