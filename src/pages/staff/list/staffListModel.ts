import type { StaffResponse } from "../../../types/api";

export type StaffFilterKey = "todos" | "activos" | "inactivos" | "administradores";
export type StaffSortKey = "recientes" | "nombre" | "correo" | "departamento" | "rol" | "estado";

export const FILTER_KEYS: StaffFilterKey[] = ["todos", "activos", "inactivos", "administradores"];

/** Quién, dónde, cómo se le escribe, qué puede hacer y si opera; sin «id», que el servidor no ordena. */
export const STAFF_COLUMNS: { key: StaffSortKey; label: string }[] = [
  { key: "nombre", label: "Nombre" },
  { key: "departamento", label: "Departamento" },
  { key: "correo", label: "Correo" },
  { key: "rol", label: "Rol" },
  { key: "estado", label: "Estado" },
];

/** Server-sorted orders offered by the phone filter sheet, as "key:dir". */
export const STAFF_SORT_OPTIONS: { value: string; label: string }[] = [
  { value: "recientes:desc", label: "Alta reciente" },
  { value: "recientes:asc", label: "Colaboradores más antiguos" },
  { value: "nombre:asc", label: "Nombre (A–Z)" },
  { value: "nombre:desc", label: "Nombre (Z–A)" },
  { value: "correo:asc", label: "Correo (A–Z)" },
  { value: "departamento:asc", label: "Departamento (A–Z)" },
  { value: "rol:asc", label: "Rol (A–Z)" },
  { value: "estado:desc", label: "Activos primero" },
];

/** The directory's starting sort (useStaffDirectory): newest staff first. */
export const DEFAULT_STAFF_SORT_VALUE = "recientes:desc";

/** Any direction other than "desc" is read as ascending. */
export function parseStaffSortValue(value: string): { key: StaffSortKey; dir: "asc" | "desc" } {
  const [rawKey, rawDir] = value.split(":");
  return { key: rawKey as StaffSortKey, dir: rawDir === "desc" ? "desc" : "asc" };
}

export function staffFullName(member: Pick<StaffResponse, "firstName" | "lastName">): string {
  return `${member.firstName} ${member.lastName}`;
}

/** Desactivar, eliminar o marcar en lote solo lo hace un administrador y nunca sobre sí mismo. */
export function canManageStaff(member: Pick<StaffResponse, "id">, isAdmin: boolean, ownStaffId: number | undefined): boolean {
  return isAdmin && member.id !== ownStaffId;
}

/** Quién quedó fuera de una acción en lote, por nombre y no por conteo. */
export function bulkFailureMessage(failedNames: readonly string[]): string | null {
  if (failedNames.length === 0) return null;
  return failedNames.length === 1
    ? `No se pudo completar la acción sobre ${failedNames[0]}. El resto sí se aplicó.`
    : `No se pudo completar la acción sobre ${failedNames.length} colaboradores: ${failedNames.join(", ")}. El resto sí se aplicó.`;
}
