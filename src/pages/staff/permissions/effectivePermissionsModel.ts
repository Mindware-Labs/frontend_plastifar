import { DEFAULT_PERMISSION_GROUPS, flattenPermissions } from "../../../lib/permissionCatalog.ts";
import type { Permission, PermissionGroup, StaffDetail } from "../../../types/permissions";

export type PermissionStatusFilter = "todos" | "permitidos" | "noPermitidos";
export type PermissionOverride = "grant" | "revoke" | "reset";

/** Un permiso del catálogo con lo que esta persona puede hacer hoy y por qué. */
export interface UnifiedPermissionItem {
  key: string;
  label: string;
  hint: string;
  module: string;
  requires?: string;
  reserved: boolean;
  isAllowed: boolean;
  isCustomGranted: boolean;
  isCustomRevoked: boolean;
  scope: "todos" | "departamentos" | null;
  departments: string[];
  denialReason: string | null;
}

type StaffAccessState = Pick<StaffDetail, "isActive" | "accesses">;

/** Por qué falta un permiso, de la causa más directa a la más general. */
export function denialReasonFor(isCustomRevoked: boolean, staff: StaffAccessState, permission: Pick<Permission, "reserved">): string {
  if (isCustomRevoked) return "Revocado individualmente para este usuario";
  if (!staff.isActive) return "Colaborador desactivado";
  if (staff.accesses.length === 0) return "Sin departamentos ni roles asignados";
  if (permission.reserved) return "Función del sistema reservada";
  return "Ningún rol asignado otorga este permiso";
}

/** Cruza el catálogo con los permisos efectivos y las excepciones individuales; una revocación manda sobre todo. */
export function buildPermissionMatrix(
  staff: Pick<StaffDetail, "isActive" | "accesses" | "effectivePermissions" | "grantedPermissions" | "revokedPermissions">,
  catalogGroups: PermissionGroup[],
) {
  const flattened = flattenPermissions(catalogGroups.length > 0 ? catalogGroups : DEFAULT_PERMISSION_GROUPS);
  const grantedSet = new Set(staff.grantedPermissions ?? []);
  const revokedSet = new Set(staff.revokedPermissions ?? []);

  const effectiveMap = new Map<string, { scope: "todos" | "departamentos"; departments: string[] }>();
  for (const ep of staff.effectivePermissions) {
    effectiveMap.set(ep.permission.key, { scope: ep.scope, departments: ep.departments });
  }

  const modules = Array.from(new Set(flattened.map((f) => f.module))).sort((a, b) => a.localeCompare(b, "es"));

  const items: UnifiedPermissionItem[] = flattened.map(({ module, permission }) => {
    const match = effectiveMap.get(permission.key);
    const isCustomGranted = grantedSet.has(permission.key);
    const isCustomRevoked = revokedSet.has(permission.key);
    const isAllowed = !isCustomRevoked && (isCustomGranted || match !== undefined);

    return {
      key: permission.key,
      label: permission.label,
      hint: permission.hint,
      module,
      requires: permission.requires,
      reserved: permission.reserved,
      isAllowed,
      isCustomGranted,
      isCustomRevoked,
      scope: isCustomGranted ? "todos" : (match?.scope ?? null),
      departments: isCustomGranted ? [] : (match?.departments ?? []),
      denialReason: isAllowed ? null : denialReasonFor(isCustomRevoked, staff, permission),
    };
  });

  const allowedCount = items.filter((item) => item.isAllowed).length;
  return {
    items,
    modules,
    allowedCount,
    deniedCount: items.length - allowedCount,
    totalCount: items.length,
    hasRevocations: revokedSet.size > 0,
  };
}

interface PermissionFilters {
  status: PermissionStatusFilter;
  module: string;
  search: string;
}

/** Filtra por estado, módulo y texto (nombre, código, módulo, explicación o departamento). */
export function filterPermissions(items: UnifiedPermissionItem[], { status, module, search }: PermissionFilters) {
  const term = search.trim().toLowerCase();

  return items.filter((item) => {
    if (status === "permitidos" && !item.isAllowed) return false;
    if (status === "noPermitidos" && item.isAllowed) return false;
    if (module !== "todos" && item.module !== module) return false;
    if (!term) return true;
    return (
      item.label.toLowerCase().includes(term) ||
      item.key.toLowerCase().includes(term) ||
      item.module.toLowerCase().includes(term) ||
      item.hint.toLowerCase().includes(term) ||
      item.departments.some((d) => d.toLowerCase().includes(term))
    );
  });
}

/** Una excepción se restablece; sin excepción, lo permitido se puede quitar y lo denegado conceder. */
export function overrideFor(item: Pick<UnifiedPermissionItem, "isCustomGranted" | "isCustomRevoked" | "isAllowed">): PermissionOverride {
  if (item.isCustomGranted || item.isCustomRevoked) return "reset";
  return item.isAllowed ? "revoke" : "grant";
}

export const OVERRIDE_RECEIPT_TITLES: Record<PermissionOverride, string> = {
  grant: "Permiso otorgado",
  revoke: "Permiso restringido",
  reset: "Permiso restablecido",
};
