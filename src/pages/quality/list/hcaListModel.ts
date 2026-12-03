import type { HeaderTagTone } from "../../../components/ui/HeaderTag";
import type { ListSortOption } from "../../../components/ui/ListSortMenu";
import type { HcaQuery, HcaStatus, SheetCounts } from "../../../types/quality";

export type HcaSortKey = "fecha" | "numero" | "cliente";
export type HcaChipKey = "todas" | HcaStatus;

/** Filtro por estado en la cabecera, como en Discrepancias y Retiros; el servidor filtra por `status`. */
export const HCA_CHIPS: {
  key: HcaChipKey;
  singular: string;
  plural: string;
  countKey: keyof SheetCounts;
  tone: HeaderTagTone;
}[] = [
  { key: "todas", singular: "HCA", plural: "HCA", countKey: "all", tone: "neutral" },
  { key: "Abierta", singular: "registrada", plural: "registradas", countKey: "open", tone: "blue" },
  { key: "En análisis", singular: "en análisis", plural: "en análisis", countKey: "inAnalysis", tone: "amber" },
  { key: "En ejecución", singular: "en ejecución", plural: "en ejecución", countKey: "inExecution", tone: "amber" },
  { key: "En verificación", singular: "en verificación", plural: "en verificación", countKey: "inVerification", tone: "amber" },
  { key: "Cerrada", singular: "cerrada", plural: "cerradas", countKey: "closed", tone: "emerald" },
];

/** Orden con el que arranca la lista; el panel de filtros del teléfono lo cuenta como activo si cambia. */
export const DEFAULT_HCA_SORT_VALUE = "fecha:desc";

export const HCA_SORT_OPTIONS: ListSortOption[] = [
  { value: "fecha:desc", label: "Fecha (recientes)" },
  { value: "fecha:asc", label: "Fecha (antiguas)" },
  { value: "numero:desc", label: "Código (recientes)" },
  { value: "cliente:asc", label: "Cliente (A–Z)" },
];

export interface HcaFilters {
  search: string;
  clientId: string;
  productId: string;
  plantId: string;
  productLineId: string;
  from: string;
  to: string;
  chip: HcaChipKey;
  pageSize: number;
  sort: { key: HcaSortKey; dir: "asc" | "desc" };
}

export const EMPTY_NARROW_FILTERS = { clientId: "todos", productId: "todos", plantId: "todas", productLineId: "todas", from: "", to: "" };

export function hcaCriteria(filters: HcaFilters, debouncedSearch: string): Omit<HcaQuery, "page"> {
  return {
    pageSize: filters.pageSize,
    search: debouncedSearch || undefined,
    clientId: filters.clientId === "todos" ? undefined : Number(filters.clientId),
    productId: filters.productId === "todos" ? undefined : Number(filters.productId),
    plantId: filters.plantId === "todas" ? undefined : Number(filters.plantId),
    productLineId: filters.productLineId === "todas" ? undefined : Number(filters.productLineId),
    from: filters.from || undefined,
    to: filters.to || undefined,
    status: filters.chip === "todas" ? undefined : filters.chip,
    sort: filters.sort.key,
    dir: filters.sort.dir,
  };
}

/** Filtros del panel activos (cliente, producto, planta, línea y fechas cuentan uno cada uno). */
export function narrowFiltersCount(filters: Pick<HcaFilters, "clientId" | "productId" | "plantId" | "productLineId" | "from" | "to">): number {
  return (
    (filters.clientId !== "todos" ? 1 : 0) +
    (filters.productId !== "todos" ? 1 : 0) +
    (filters.plantId !== "todas" ? 1 : 0) +
    (filters.productLineId !== "todas" ? 1 : 0) +
    (filters.from || filters.to ? 1 : 0)
  );
}

/** Estado del listado guardado al abrir la ficha; lo que no tenga la forma esperada se ignora. */
export function parseHcaListState(state: Record<string, unknown>): Partial<HcaFilters> {
  const parsed: Partial<HcaFilters> = {};
  if (typeof state.search === "string") parsed.search = state.search;
  if (typeof state.clientId === "string") parsed.clientId = state.clientId;
  if (typeof state.productId === "string") parsed.productId = state.productId;
  if (typeof state.plantId === "string") parsed.plantId = state.plantId;
  if (typeof state.productLineId === "string") parsed.productLineId = state.productLineId;
  if (typeof state.from === "string") parsed.from = state.from;
  if (typeof state.to === "string") parsed.to = state.to;
  if (typeof state.chip === "string" && HCA_CHIPS.some((c) => c.key === state.chip)) parsed.chip = state.chip as HcaChipKey;
  if (typeof state.pageSize === "number") parsed.pageSize = state.pageSize;
  if (typeof state.sortKey === "string" && (state.sortDir === "asc" || state.sortDir === "desc")) {
    parsed.sort = { key: state.sortKey as HcaSortKey, dir: state.sortDir };
  }
  return parsed;
}

export function hcaListState(filters: HcaFilters, page: number, summaryId: number): Record<string, unknown> {
  return {
    search: filters.search,
    clientId: filters.clientId,
    productId: filters.productId,
    plantId: filters.plantId,
    productLineId: filters.productLineId,
    from: filters.from,
    to: filters.to,
    chip: filters.chip,
    pageSize: filters.pageSize,
    page,
    sortKey: filters.sort.key,
    sortDir: filters.sort.dir,
    summaryId,
  };
}

/** Lo que se guarda para volver al listado desde la ficha completa de la HCA. */
export function hcaReturnSnapshot(
  row: { number: string; clientName?: string | null } | undefined,
  listState: Record<string, unknown>,
  scrollY: number,
) {
  return {
    listPath: "/calidad/hca",
    scrollY,
    bannerTitle: "Hecho, Causa y Acción (HCA)",
    bannerDetail: row ? `${row.number} · ${row.clientName ?? "Sin cliente"}` : undefined,
    listState,
  };
}
