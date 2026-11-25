import type { DiscrepancyListResponse, DiscrepancyQuery } from "../../../api/discrepancies";
import type { ListSortOption } from "../../../components/ui/ListSortMenu";
import type { DiscrepancyStatus } from "../../../types/discrepancies";

export type DiscrepancyChipKey = "todas" | DiscrepancyStatus | "hallazgo";
export type DiscrepancySortKey = "fecha" | "numero" | "ticket" | "cliente";

/** Etiquetas de la cabecera; «hallazgo» no es un estado sino las que tienen algún punto de seguridad positivo. */
export const DISCREPANCY_CHIPS: {
  key: DiscrepancyChipKey;
  status?: string;
  countKey: keyof DiscrepancyListResponse["counts"];
  singular: string;
  plural: string;
  title: string;
}[] = [
  { key: "todas", countKey: "all", singular: "investigación", plural: "investigaciones", title: "Mostrar todas las investigaciones de discrepancia" },
  { key: "En investigación", status: "En investigación", countKey: "investigating", singular: "registrada", plural: "registradas", title: "Filtrar por discrepancias registradas" },
  { key: "Completada", status: "Completada", countKey: "completed", singular: "completada", plural: "completadas", title: "Filtrar por discrepancias completadas" },
  { key: "Aprobada", status: "Aprobada", countKey: "approved", singular: "aprobada", plural: "aprobadas", title: "Filtrar por investigaciones aprobadas" },
  { key: "Devuelta", status: "Devuelta", countKey: "returned", singular: "devuelta", plural: "devueltas", title: "Filtrar por investigaciones devueltas" },
  { key: "hallazgo", status: "hallazgo", countKey: "withFinding", singular: "hallazgo de seguridad", plural: "hallazgo de seguridad", title: "Filtrar por discrepancias con hallazgo de seguridad" },
];

/** Orden con el que arranca la lista; el panel de filtros del teléfono lo cuenta como activo si cambia. */
export const DEFAULT_DISCREPANCY_SORT_VALUE = "fecha:desc";

export const DISCREPANCY_SORT_OPTIONS: ListSortOption[] = [
  { value: "fecha:desc", label: "Fecha (recientes)" },
  { value: "fecha:asc", label: "Fecha (antiguas)" },
  { value: "numero:desc", label: "Número (recientes)" },
  { value: "ticket:desc", label: "Ticket (recientes)" },
  { value: "cliente:asc", label: "Cliente (A–Z)" },
];

export interface DiscrepancyFilters {
  search: string;
  clientId: string;
  from: string;
  to: string;
  chip: DiscrepancyChipKey;
  pageSize: number;
  sort: { key: DiscrepancySortKey; dir: "asc" | "desc" };
}

export function discrepancyCriteria(filters: DiscrepancyFilters, debouncedSearch: string): Omit<DiscrepancyQuery, "page"> {
  return {
    pageSize: filters.pageSize,
    search: debouncedSearch || undefined,
    clientId: filters.clientId === "todos" ? undefined : Number(filters.clientId),
    from: filters.from || undefined,
    to: filters.to || undefined,
    status: DISCREPANCY_CHIPS.find((c) => c.key === filters.chip)?.status,
    sort: filters.sort.key,
    dir: filters.sort.dir,
  };
}

/** Filtros del panel activos: cliente y cada fecha cuentan uno. */
export function discrepancyNarrowCount(filters: Pick<DiscrepancyFilters, "clientId" | "from" | "to">): number {
  return (filters.clientId !== "todos" ? 1 : 0) + (filters.from !== "" ? 1 : 0) + (filters.to !== "" ? 1 : 0);
}

/** Estado guardado al abrir la ficha; el chip se acepta tal cual llega. */
export function parseDiscrepancyListState(state: Record<string, unknown>): Partial<DiscrepancyFilters> {
  const parsed: Partial<DiscrepancyFilters> = {};
  if (typeof state.search === "string") parsed.search = state.search;
  if (typeof state.clientId === "string") parsed.clientId = state.clientId;
  if (typeof state.from === "string") parsed.from = state.from;
  if (typeof state.to === "string") parsed.to = state.to;
  if (typeof state.chip === "string") parsed.chip = state.chip as DiscrepancyChipKey;
  if (typeof state.pageSize === "number") parsed.pageSize = state.pageSize;
  if (typeof state.sortKey === "string" && (state.sortDir === "asc" || state.sortDir === "desc")) {
    parsed.sort = { key: state.sortKey as DiscrepancySortKey, dir: state.sortDir };
  }
  return parsed;
}

export function discrepancyReturnSnapshot(
  row: { number: string; clientName: string | null } | undefined,
  filters: DiscrepancyFilters,
  page: number,
  summaryId: number,
  scrollY: number,
) {
  return {
    listPath: "/discrepancias",
    scrollY,
    bannerTitle: "Discrepancias",
    bannerDetail: row ? `${row.number} · ${row.clientName}` : undefined,
    listState: {
      search: filters.search,
      clientId: filters.clientId,
      from: filters.from,
      to: filters.to,
      chip: filters.chip,
      pageSize: filters.pageSize,
      page,
      sortKey: filters.sort.key,
      sortDir: filters.sort.dir,
      summaryId,
    },
  };
}

export function discrepancyExportDetail(count: number): string {
  return `${count} ${count === 1 ? "investigación en el archivo" : "investigaciones en el archivo"}`;
}
