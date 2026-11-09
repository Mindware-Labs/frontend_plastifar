import { CheckCheck, RotateCcw } from "lucide-react";
import { SearchInput } from "../../../components/ui/SearchInput";

/** Acciones masivas junto al buscador (altura alineada con SearchInput). */
const bulkGrantRevokeBtnClass =
  "inline-flex h-7 items-center gap-0.5 rounded-md px-1.5 text-[10.5px] font-medium leading-none text-zinc-600 outline-none transition-colors hover:bg-white hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-brand-red/25 disabled:pointer-events-none disabled:opacity-35 cursor-pointer";

interface PermissionSearchBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  isSystem: boolean;
  grantedCount: number;
  totalCatalogCount: number;
  onGrantAll: () => void;
  onRevokeAll: () => void;
}

export function PermissionSearchBar({
  search,
  onSearchChange,
  isSystem,
  grantedCount,
  totalCatalogCount,
  onGrantAll,
  onRevokeAll,
}: PermissionSearchBarProps) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholder="Buscar permiso…"
        className="min-w-0 flex-1"
      />
      {!isSystem && (
        <div
          className="flex h-8 shrink-0 items-center gap-px rounded-lg border border-zinc-200/90 bg-zinc-50/90 p-0.5 shadow-2xs"
          role="group"
          aria-label="Acciones masivas sobre permisos"
        >
          <button
            type="button"
            onClick={onGrantAll}
            disabled={grantedCount === totalCatalogCount}
            className={bulkGrantRevokeBtnClass}
            title="Conceder todos los permisos"
          >
            <CheckCheck className="h-3 w-3 shrink-0 text-brand-green" aria-hidden />
            Conceder todos
          </button>
          <span aria-hidden className="h-4 w-px shrink-0 bg-zinc-200/90" />
          <button
            type="button"
            onClick={onRevokeAll}
            disabled={grantedCount === 0}
            className={bulkGrantRevokeBtnClass}
            title="Quitar todos los permisos"
          >
            <RotateCcw className="h-3 w-3 shrink-0 text-zinc-400" aria-hidden />
            Quitar todos
          </button>
        </div>
      )}
    </div>
  );
}
