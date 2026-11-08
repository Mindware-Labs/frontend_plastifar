import { CheckCircle2, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { DetailCard } from "../../components/ui/DetailCard";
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

  const matrix = useMemo(() => buildPermissionMatrix(staff, catalogGroups), [staff, catalogGroups]);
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
        <span className="text-[11.5px] text-zinc-500 font-medium">
          {staff.isAdmin ? "Acceso total de administrador" : `${allowedCount} de ${totalCount} permisos habilitados`}
        </span>
      }
    >
      <div className="border-b border-zinc-100 bg-zinc-50/70 px-4 py-2.5 text-[12px] text-zinc-500">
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
        {actionError && <p className="mt-1.5 text-[11.5px] font-medium text-rose-600">{actionError}</p>}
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
