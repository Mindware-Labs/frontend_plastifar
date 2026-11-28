import { CheckCircle2, LogOut, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { DetailCard } from "../../components/ui/DetailCard";
import { useAuth } from "../../context/useAuth";
import { useViewRegion } from "../../hooks/useViewRegion";
import { DEFAULT_PERMISSION_GROUPS } from "../../lib/permissionCatalog";
import type { PermissionGroup, StaffDetail } from "../../types/permissions";
import { buildPermissionMatrix, filterPermissions, type PermissionStatusFilter } from "./permissions/effectivePermissionsModel";
import { PermissionMatrixEmpty } from "./permissions/PermissionMatrixEmpty";
import { PermissionMatrixTable } from "./permissions/PermissionMatrixTable";
import { PermissionMatrixToolbar } from "./permissions/PermissionMatrixToolbar";
import { usePermissionOverrides } from "./permissions/usePermissionOverrides";
import { STAFF_PERMISSIONS_SECTION_ID } from "./staffSections";

interface StaffEffectivePermissionsCardProps {
  staff: StaffDetail;
  catalogGroups?: PermissionGroup[];
  onReload?: () => Promise<unknown> | void;
}

/** Auditoría de lo que el colaborador puede hacer hoy, con excepciones individuales para conceder o quitar permisos. */
export function StaffEffectivePermissionsCard({
  staff,
  catalogGroups = DEFAULT_PERMISSION_GROUPS,
  onReload,
}: StaffEffectivePermissionsCardProps) {
  const [status, setStatus] = useState<PermissionStatusFilter>("todos");
  const [search, setSearch] = useState("");
  const [selectedModule, setSelectedModule] = useState<string>("todos");
  const { busyKey, actionError, override } = usePermissionOverrides(staff.id, onReload);
  const { user } = useAuth();
  const isSelf = user?.staffId === staff.id;

  // La supervisión regional solo se concede a gente de RD: viendo otra región, el colaborador es de ella y no se ofrece.
  const viewing = useViewRegion() !== null;
  const parentRegion = user?.regionIsParent !== false && !viewing;
  const groups = useMemo(
    () => (parentRegion ? catalogGroups : catalogGroups.filter((group) => group.module !== "Supervisión regional")),
    [catalogGroups, parentRegion],
  );
  const matrix = useMemo(() => buildPermissionMatrix(staff, groups), [staff, groups]);
  const { allowedCount, deniedCount, totalCount } = matrix;
  const filteredItems = useMemo(
    () => filterPermissions(matrix.items, { status, module: selectedModule, search }),
    [matrix.items, status, selectedModule, search],
  );

  return (
    <DetailCard
      id={STAFF_PERMISSIONS_SECTION_ID}
      icon={ShieldCheck}
      title={`Permisos efectivos y restricciones (${allowedCount} permitidos · ${deniedCount} no permitidos)`}
      aside={
        <span className="text-[11.5px] text-faint font-medium max-sm:hidden">
          {staff.isAdmin ? "Acceso total de administrador" : `${allowedCount} de ${totalCount} permisos habilitados`}
        </span>
      }
    >
      <div className="border-b border-line-soft bg-zinc-50/70 px-4 py-2.5 text-[12px] text-faint">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <span>
            Auditoría y control de permisos de este colaborador. Puedes personalizar excepciones individuales (conceder o
            quitar) directamente para su cuenta.
          </span>
          {staff.isAdmin && (
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 shrink-0">
              <CheckCircle2 className="size-3.5" />
              <span>Privilegios totales de administrador</span>
            </span>
          )}
        </div>
        {/* El servidor cierra las sesiones de la persona en cuanto cambia una
            excepción, para que aplique ya y no al vencer el token. Avisarlo
            antes evita que alguien lo lea como un fallo. */}
        <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] leading-snug text-warn">
          <LogOut aria-hidden className="mt-px size-3.5 shrink-0" />
          <span>
            {isSelf
              ? "Estás editando tu propia cuenta: cada cambio cierra tus sesiones abiertas, esta incluida, y tendrás que volver a entrar."
              : `Cada cambio cierra las sesiones abiertas de ${staff.firstName} para que aplique de inmediato.`}
          </span>
        </p>
        {actionError && (
          <p role="alert" className="mt-1.5 text-[11.5px] font-medium text-brand-red">
            {actionError}
          </p>
        )}
      </div>

      <PermissionMatrixToolbar
        status={status}
        onStatusChange={setStatus}
        counts={{ total: totalCount, allowed: allowedCount, denied: deniedCount }}
        modules={matrix.modules}
        module={selectedModule}
        onModuleChange={setSelectedModule}
        search={search}
        onSearchChange={setSearch}
      />

      {filteredItems.length === 0 ? (
        <PermissionMatrixEmpty
          adminWithoutRestrictions={status === "noPermitidos" && staff.isAdmin && !matrix.hasRevocations}
          nothingAllowed={status === "permitidos" && allowedCount === 0}
          filtered={Boolean(search) || selectedModule !== "todos"}
          onClearFilters={() => {
            setSearch("");
            setSelectedModule("todos");
          }}
        />
      ) : (
        <PermissionMatrixTable items={filteredItems} busyKey={busyKey} onOverride={(key, action) => void override(key, action)} />
      )}
    </DetailCard>
  );
}
