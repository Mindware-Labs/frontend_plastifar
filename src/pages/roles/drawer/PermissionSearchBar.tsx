import { CheckCheck, RotateCcw } from "lucide-react";
import { SearchInput } from "../../../components/ui/SearchInput";
import { useIsMobile } from "../../../hooks/useIsMobile";

/** Acciones masivas junto al buscador (altura alineada con SearchInput). */
const bulkGrantRevokeBtnClass =
  "inline-flex h-7 items-center gap-0.5 rounded-md px-1.5 text-[10.5px] font-medium leading-none text-subtle outline-none transition-colors hover:bg-white hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-red/25 disabled:pointer-events-none disabled:opacity-35 cursor-pointer";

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
  // At 360 px the field and both bulk actions do not fit one row: the field got squeezed to a stub.
  const phone = useIsMobile(639);
  const buttonClass = phone
    ? `${bulkGrantRevokeBtnClass} !h-9 flex-1 justify-center gap-1 !text-[12.5px]`
    : bulkGrantRevokeBtnClass;

  return (
    <div className={phone ? "flex min-w-0 flex-col gap-2" : "flex min-w-0 items-center gap-2"}>
      <SearchInput
        value={search}
        onChange={onSearchChange}
        placeholder="Buscar permiso…"
        className={phone ? "w-full" : "min-w-0 flex-1"}
        inputClassName={phone ? "max-sm:h-10 max-sm:text-base" : ""}
      />
      {!isSystem && (
        <div
          className={`flex shrink-0 items-center gap-px rounded-lg border border-line bg-zinc-50/90 p-0.5 shadow-2xs ${
            phone ? "h-10 w-full" : "h-8"
          }`}
          role="group"
          aria-label="Acciones masivas sobre permisos"
        >
          <button
            type="button"
            onClick={onGrantAll}
            disabled={grantedCount === totalCatalogCount}
            className={buttonClass}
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
            className={buttonClass}
            title="Quitar todos los permisos"
          >
            <RotateCcw className="h-3 w-3 shrink-0 text-faint" aria-hidden />
            Quitar todos
          </button>
        </div>
      )}
    </div>
  );
}
