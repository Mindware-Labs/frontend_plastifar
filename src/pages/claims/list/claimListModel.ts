import type { ListSortOption } from "../../../components/ui/ListSortMenu";

export type ClaimSortKey = "fecha" | "cliente" | "total" | "ticket";

/** Orden con el que arranca la lista; el panel de filtros del teléfono lo cuenta como activo si cambia. */
export const DEFAULT_CLAIM_SORT_VALUE = "fecha:desc";

export const CLAIM_SORT_OPTIONS: ListSortOption[] = [
  { value: "fecha:desc", label: "Fecha (recientes)" },
  { value: "fecha:asc", label: "Fecha (antiguas)" },
  { value: "cliente:asc", label: "Cliente (A–Z)" },
  { value: "total:desc", label: "Mayor monto" },
  { value: "ticket:desc", label: "Ticket (recientes)" },
];
