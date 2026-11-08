import type { TicketTopicQuery } from "../../../api/ticketTopics";
import type { HeaderTagTone } from "../../../components/ui/HeaderTag";
import type { TicketTopicCounts } from "../../../types/api";

export type MotivoStatusFilter = "todos" | "activos" | "inactivos";
export type MotivoBulkAction = "activate" | "deactivate" | "delete";

export interface MotivoFilters {
  search: string;
  status: MotivoStatusFilter;
  departmentId: number | "todos";
  priority: string;
  pageSize: number;
}

export const MOTIVO_STATUS_TAGS: {
  key: MotivoStatusFilter;
  countKey: keyof TicketTopicCounts;
  singular: string;
  plural: string;
  tone: HeaderTagTone;
  dot?: boolean;
  title: string;
}[] = [
  { key: "todos", countKey: "all", singular: "motivo", plural: "motivos", tone: "neutral", title: "Mostrar todos los motivos" },
  { key: "activos", countKey: "active", singular: "activo", plural: "activos", tone: "emerald", dot: true, title: "Filtrar por motivos activos" },
  { key: "inactivos", countKey: "inactive", singular: "inactivo", plural: "inactivos", tone: "red", dot: true, title: "Filtrar por motivos inactivos" },
];

/** El tono no decora: dice cuánta prisa mete cada motivo en el SLA del ticket. */
const PRIORITY_BADGE_CLASS: Record<string, string> = {
  Emergencia: "border-red-200 bg-red-50 text-red-800",
  Alta: "border-amber-200 bg-amber-50 text-amber-800",
  Normal: "border-line-strong bg-canvas text-ink",
  Baja: "border-line-strong bg-canvas text-subtle",
};

/** Una prioridad desconocida se pinta como Normal. */
export function priorityBadgeClass(priority: string): string {
  return PRIORITY_BADGE_CLASS[priority] ?? PRIORITY_BADGE_CLASS.Normal;
}

export function motivoCriteria(filters: MotivoFilters, debouncedSearch: string): Omit<TicketTopicQuery, "page"> {
  return {
    pageSize: filters.pageSize,
    search: debouncedSearch || undefined,
    status: filters.status,
    departmentId: filters.departmentId === "todos" ? undefined : filters.departmentId,
    priority: filters.priority === "todas" ? undefined : filters.priority,
  };
}

/** Filtros de la barra (el estado vive en la cabecera); deciden si se muestra «Limpiar». */
export function hasToolbarFilters(filters: MotivoFilters): boolean {
  return Boolean(filters.search || filters.departmentId !== "todos" || filters.priority !== "todas");
}

/** Si la lista vacía se debe a algún filtro, incluido el estado de la cabecera. */
export function isFilteredList(filters: MotivoFilters, debouncedSearch: string): boolean {
  return Boolean(
    debouncedSearch || filters.status !== "todos" || filters.departmentId !== "todos" || filters.priority !== "todas",
  );
}

/** Aviso cuando un borrado en lote omite motivos que algún ticket usa. */
export function bulkDeleteShortfall(
  action: MotivoBulkAction,
  result: { updatedCount: number; totalRequested: number },
): string | null {
  if (action !== "delete" || result.updatedCount >= result.totalRequested) return null;
  return `Se eliminaron ${result.updatedCount} de ${result.totalRequested}. Los demás están en uso en tickets; desactívalos en su lugar.`;
}
