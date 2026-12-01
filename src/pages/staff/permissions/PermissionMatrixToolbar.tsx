import { Layers } from "lucide-react";
import { FilterDropdown } from "../../../components/ui/FilterDropdown";
import { SearchInput } from "../../../components/ui/SearchInput";
import { SegmentedFilter } from "../../../components/ui/SegmentedFilter";
import type { PermissionStatusFilter } from "./effectivePermissionsModel";

interface PermissionMatrixToolbarProps {
  status: PermissionStatusFilter;
  onStatusChange: (status: PermissionStatusFilter) => void;
  counts: { total: number; allowed: number; denied: number };
  modules: string[];
  module: string;
  onModuleChange: (module: string) => void;
  search: string;
  onSearchChange: (search: string) => void;
}

/** Estado (con conteos), módulo y búsqueda de la matriz de permisos. */
export function PermissionMatrixToolbar({
  status,
  onStatusChange,
  counts,
  modules,
  module,
  onModuleChange,
  search,
  onSearchChange,
}: PermissionMatrixToolbarProps) {
  return (
    <div className="flex flex-col gap-2.5 border-b border-line-soft bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedFilter<PermissionStatusFilter>
          items={[
            { key: "todos", label: "Todos", count: counts.total },
            { key: "permitidos", label: "Permitidos", count: counts.allowed },
            { key: "noPermitidos", label: "No permitidos", count: counts.denied },
          ]}
          value={status}
          onChange={onStatusChange}
          aria-label="Filtrar por estado del permiso"
        />

        <FilterDropdown
          triggerLabel={module === "todos" ? "Módulo" : undefined}
          title="Seleccionar módulo"
          aria-label="Filtrar por módulo"
          value={module}
          onChange={onModuleChange}
          searchable
          searchPlaceholder="Buscar módulo…"
          defaultIcon={<Layers className="h-3.5 w-3.5 text-zinc-500" />}
          options={[
            { value: "todos", label: `Todos los módulos (${modules.length})` },
            ...modules.map((m) => ({ value: m, label: m })),
          ]}
        />
      </div>

      <div className="w-full sm:w-64">
        <SearchInput value={search} onChange={onSearchChange} placeholder="Buscar permiso, acción o código..." />
      </div>
    </div>
  );
}
