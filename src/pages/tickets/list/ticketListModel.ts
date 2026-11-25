import type { SortDir } from "../../../components/ui/DataTable";
import type { TicketListItemResponse } from "../../../types/api";
import type { TicketFilterOption } from "../TicketFilterDropdown";

export type TicketFilterKey = "todos" | "abiertos" | "por-vencer" | "vencidos" | "espera" | "cerrados";
export type TicketSortKey = "numero" | "asunto" | "cliente" | "departamento" | "prioridad" | "estado" | "sla" | "actividad";
export interface TicketSort {
  key: TicketSortKey;
  dir: SortDir;
}

// Múltiplos de 3 para mantener la simetría exacta de la cuadrícula 3×3 en escritorio.
export const CARD_PAGE_SIZES = [9, 18, 27, 45];

/** Orden con el que arranca la lista; el panel de filtros lo marca como «distinto» si cambia. */
export const DEFAULT_SORT_VALUE = "actividad:desc";

export const SORT_OPTIONS: TicketFilterOption[] = [
  { value: "actividad:desc", label: "Actividad reciente" },
  { value: "actividad:asc", label: "Actividad más antigua" },
  { value: "sla:asc", label: "SLA próximo a vencer" },
  { value: "prioridad:desc", label: "Mayor prioridad" },
  { value: "numero:desc", label: "Código (recientes)" },
  { value: "cliente:asc", label: "Cliente (A–Z)" },
  { value: "departamento:asc", label: "Departamento (A–Z)" },
];

/** Prioridades que se pueden fijar en lote. */
export const BULK_PRIORITY_OPTIONS = [
  { value: "Emergencia", label: "Emergencia" },
  { value: "Alta", label: "Alta" },
  { value: "Normal", label: "Normal" },
  { value: "Baja", label: "Baja" },
];

/** Valor del menú de orden («clave:dirección») a criterio; null si no es válido. */
export function parseSortValue(value: string): TicketSort | null {
  const [key, dir] = value.split(":") as [TicketSortKey, SortDir];
  return key && (dir === "asc" || dir === "desc") ? { key, dir } : null;
}

const FILTER_KEYS: readonly TicketFilterKey[] = ["todos", "abiertos", "por-vencer", "vencidos", "espera", "cerrados"];

/** Vista de estado que pide la URL (`?estado=`, p. ej. desde el tablero); null si no es una de las vistas. */
export function parseFilterKey(value: string | null): TicketFilterKey | null {
  return FILTER_KEYS.find((key) => key === value) ?? null;
}

const CLIENT_COLORS = [
  "bg-sky-400",
  "bg-teal-400",
  "bg-indigo-500",
  "bg-purple-500",
  "bg-emerald-500",
  "bg-pink-400",
  "bg-amber-500",
  "bg-blue-500",
];

/** Color estable por nombre de cliente para el punto de su franja. */
export function clientDotColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return CLIENT_COLORS[Math.abs(hash) % CLIENT_COLORS.length];
}

/** Departamento de la tarjeta con su ruta jerárquica; null si no tiene. */
export function cardDepartmentLabel(
  ticket: Pick<TicketListItemResponse, "departmentId" | "departmentName">,
  pathById: ReadonlyMap<number, string>,
): string | null {
  if (!ticket.departmentName || ticket.departmentName === "Sin departamento") return null;
  return (ticket.departmentId != null ? pathById.get(ticket.departmentId) : undefined) ?? ticket.departmentName;
}

/** Selección de la página visible: ninguna, toda o parte. */
export function pageSelectionState(visibleIds: readonly number[], selected: ReadonlySet<number>): boolean | "mixed" {
  const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
  if (allSelected) return true;
  return visibleIds.some((id) => selected.has(id)) ? "mixed" : false;
}

/** Marca o desmarca toda la página visible; lo de otras páginas no se toca. */
export function togglePageSelection(
  selected: ReadonlySet<number>,
  visibleIds: readonly number[],
  unselect: boolean,
): Set<number> {
  const next = new Set(selected);
  visibleIds.forEach((id) => (unselect ? next.delete(id) : next.add(id)));
  return next;
}

export function bulkResultDetail(result: { updatedCount: number; totalRequested: number }): string {
  const skipped = result.totalRequested - result.updatedCount;
  return skipped > 0
    ? `${result.updatedCount} de ${result.totalRequested} · ${skipped} omitidos por estar cerrados o sin permiso`
    : `${result.updatedCount} ${result.updatedCount === 1 ? "ticket" : "tickets"}`;
}
