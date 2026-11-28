import { Lock, Pencil } from "lucide-react";
import { Badge } from "../../../components/ui/Badge";
import type { RoleResponse } from "../../../types/api";
import { useIsMobile } from "../../../hooks/useIsMobile";

interface RoleSummaryCardProps {
  role: RoleResponse;
  isSystem: boolean;
  grantedCount: number;
  totalCatalogCount: number;
  coveragePercent: number;
  onEditRole?: (role: RoleResponse) => void;
}

/** Tarjeta de resumen editorial del rol con su cobertura de permisos. */
export function RoleSummaryCard({
  role,
  isSystem,
  grantedCount,
  totalCatalogCount,
  coveragePercent,
  onEditRole,
}: RoleSummaryCardProps) {
  const phone = useIsMobile(639);

  return (
    <div className={`rounded-xl border border-line bg-zinc-50/70 ${phone ? "p-3" : "p-4"}`}>
      <div className={`flex flex-wrap items-center justify-between ${phone ? "gap-2" : "gap-3"}`}>
        <div className="flex flex-wrap items-center gap-2">
          {isSystem ? (
            <Badge tone="neutral" className="gap-1 font-medium">
              <Lock className="h-3 w-3 text-faint" />
              Rol del sistema
            </Badge>
          ) : (
            <Badge tone="green" className="font-medium">
              Rol personalizado
            </Badge>
          )}

          <Badge tone={role.isActive ? "green" : "neutral"}>
            {role.isActive ? "Activo" : "Inactivo"}
          </Badge>

          {onEditRole && !isSystem && (
            <button
              type="button"
              onClick={() => onEditRole(role)}
              className="ml-1 inline-flex items-center gap-1 rounded-edge text-[11.5px] font-medium text-faint outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-red/25 cursor-pointer"
            >
              <Pencil className="h-3 w-3" />
              <span>Renombrar</span>
            </button>
          )}
        </div>

        <div className="text-[12px] tabular-nums font-medium text-subtle">
          <span className="font-semibold text-ink">{grantedCount}</span> de{" "}
          <span className="text-faint">{totalCatalogCount}</span> permisos (
          <span className="font-semibold text-ink">{coveragePercent}%</span>)
        </div>
      </div>

      {/* Barra de progreso de cobertura */}
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
        <div
          className="h-full rounded-full bg-brand-green transition-all duration-300 ease-out"
          style={{ width: `${coveragePercent}%` }}
        />
      </div>

      {isSystem && (
        <p className="mt-2.5 text-[11.5px] leading-relaxed text-faint">
          Los roles del sistema son esenciales para la operación y seguridad de Plastifar.
          Sus permisos están protegidos contra edición directa.
        </p>
      )}
    </div>
  );
}
