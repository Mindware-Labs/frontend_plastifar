import type { WithdrawalCounts, WithdrawalQuery } from "../../../api/withdrawals";
import type { ListSortOption } from "../../../components/ui/ListSortMenu";
import { WITHDRAWAL_REASONS, type WithdrawalStatus } from "../../../types/withdrawals.ts";

export type WithdrawalChipKey = "todas" | WithdrawalStatus;
export type WithdrawalSortKey = "fecha" | "numero" | "cliente" | "valor";

/** Etiquetas de estado de la cabecera; «todas» y «canceladas» van sin punto. */
export const WITHDRAWAL_CHIPS: {
  key: WithdrawalChipKey;
  status?: WithdrawalStatus;
  countKey: keyof WithdrawalCounts;
  singular: string;
  plural: string;
  title: string;
  dot: boolean;
}[] = [
  { key: "todas", countKey: "all", singular: "solicitud", plural: "solicitudes", title: "Mostrar todas las solicitudes de retiro", dot: false },
  { key: "Solicitado", status: "Solicitado", countKey: "requested", singular: "registrada", plural: "registradas", title: "Filtrar por solicitudes registradas", dot: true },
  { key: "Aprobado", status: "Aprobado", countKey: "approved", singular: "aprobada", plural: "aprobadas", title: "Filtrar por solicitudes aprobadas", dot: true },
  { key: "Retirado", status: "Retirado", countKey: "withdrawn", singular: "retirada", plural: "retiradas", title: "Filtrar por mercancía retirada", dot: true },
  { key: "Rechazado", status: "Rechazado", countKey: "rejected", singular: "rechazada", plural: "rechazadas", title: "Filtrar por solicitudes rechazadas", dot: true },
  { key: "Cancelado", status: "Cancelado", countKey: "cancelled", singular: "cancelada", plural: "canceladas", title: "Filtrar por solicitudes canceladas", dot: false },
];

export const REASON_OPTIONS = [{ value: "", label: "Todos los motivos" }, ...WITHDRAWAL_REASONS.map((value) => ({ value, label: value }))];

/** Orden con el que arranca la lista; el panel de filtros del teléfono lo cuenta como activo si cambia. */
export const DEFAULT_WITHDRAWAL_SORT_VALUE = "fecha:desc";

export const WITHDRAWAL_SORT_OPTIONS: ListSortOption[] = [
  { value: "fecha:desc", label: "Fecha (recientes)" },
  { value: "fecha:asc", label: "Fecha (antiguas)" },
  { value: "valor:desc", label: "Mayor valor" },
  { value: "numero:desc", label: "Número (recientes)" },
  { value: "cliente:asc", label: "Cliente (A–Z)" },
];

export interface WithdrawalFilters {
  search: string;
  clientId: string;
  sellerId: string;
  reason: string;
  from: string;
  to: string;
  chip: WithdrawalChipKey;
  pageSize: number;
  sort: { key: WithdrawalSortKey; dir: "asc" | "desc" };
}

export function withdrawalCriteria(filters: WithdrawalFilters, debouncedSearch: string): Omit<WithdrawalQuery, "page"> {
  return {
    pageSize: filters.pageSize,
    search: debouncedSearch || undefined,
    clientId: filters.clientId === "" ? undefined : Number(filters.clientId),
    requestedByStaffId: filters.sellerId === "" ? undefined : Number(filters.sellerId),
    reason: filters.reason || undefined,
    from: filters.from || undefined,
    to: filters.to || undefined,
    status: WITHDRAWAL_CHIPS.find((c) => c.key === filters.chip)?.status,
    sort: filters.sort.key,
    dir: filters.sort.dir,
  };
}

/** Filtros del panel activos: cliente, autor, motivo y cada fecha cuentan uno. */
export function withdrawalNarrowCount(filters: Pick<WithdrawalFilters, "clientId" | "sellerId" | "reason" | "from" | "to">): number {
  return [filters.clientId, filters.sellerId, filters.reason, filters.from, filters.to].filter((value) => value !== "").length;
}

/** Estado guardado al abrir la ficha; el estado del chip se acepta tal cual llega. */
export function parseWithdrawalListState(state: Record<string, unknown>): Partial<WithdrawalFilters> {
  const parsed: Partial<WithdrawalFilters> = {};
  if (typeof state.search === "string") parsed.search = state.search;
  if (typeof state.clientId === "string") parsed.clientId = state.clientId;
  if (typeof state.sellerId === "string") parsed.sellerId = state.sellerId;
  if (typeof state.reason === "string") parsed.reason = state.reason;
  if (typeof state.from === "string") parsed.from = state.from;
  if (typeof state.to === "string") parsed.to = state.to;
  if (typeof state.chip === "string") parsed.chip = state.chip as WithdrawalChipKey;
  if (typeof state.pageSize === "number") parsed.pageSize = state.pageSize;
  if (typeof state.sortKey === "string" && (state.sortDir === "asc" || state.sortDir === "desc")) {
    parsed.sort = { key: state.sortKey as WithdrawalSortKey, dir: state.sortDir };
  }
  return parsed;
}

export function withdrawalReturnSnapshot(
  row: { number: string; clientName: string } | undefined,
  filters: WithdrawalFilters,
  page: number,
  summaryId: number,
  scrollY: number,
) {
  return {
    listPath: "/retiros",
    scrollY,
    bannerTitle: "Retiros de mercancía",
    bannerDetail: row ? `${row.number} · ${row.clientName}` : undefined,
    listState: {
      search: filters.search,
      clientId: filters.clientId,
      sellerId: filters.sellerId,
      reason: filters.reason,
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

export function withdrawalExportDetail(count: number): string {
  return `${count} ${count === 1 ? "solicitud en el archivo" : "solicitudes en el archivo"}`;
}
