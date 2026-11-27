import type { TicketTopicQuery } from "../../../api/ticketTopics";
import type { CatalogStatusFilter } from "../catalog/catalogModel";

export interface MotivoFilters {
  search: string;
  status: CatalogStatusFilter;
  departmentId: number | "todos";
  priority: string;
  pageSize: number;
}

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
    sort: "recientes",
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
