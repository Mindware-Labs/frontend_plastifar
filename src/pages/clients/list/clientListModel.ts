import type { Client } from "../../../types/clients";

export type ClientChipKey = "todos" | "activos" | "inactivos" | "sinVendedor";

/** Claves que ClientsController ordena en servidor. */
export type ClientSortKey = "nombre" | "codigo" | "estado" | "fecha" | "actividad" | "tickets" | "contactos" | "tipo";

export type ClientFocusKey = "todos" | "sintickets" | "contickets" | "abiertos";

export const FOCUS_KEYS: ClientFocusKey[] = ["todos", "sintickets", "contickets", "abiertos"];

export const CLIENT_SORT_OPTIONS = [
  { value: "actividad:desc", label: "Actividad reciente" },
  { value: "actividad:asc", label: "Sin actividad reciente" },
  { value: "tickets:desc", label: "Más tickets" },
  { value: "tickets:asc", label: "Menos tickets" },
  { value: "contactos:desc", label: "Más contactos" },
  { value: "contactos:asc", label: "Menos contactos" },
  { value: "fecha:desc", label: "Alta reciente" },
  { value: "fecha:asc", label: "Clientes más antiguos" },
  { value: "nombre:asc", label: "Nombre (A–Z)" },
  { value: "nombre:desc", label: "Nombre (Z–A)" },
  { value: "codigo:asc", label: "Código (A–Z)" },
  { value: "estado:desc", label: "Activos primero" },
];

/** The directory's starting sort (useClientDirectory): newest clients first. */
export const DEFAULT_CLIENT_SORT_VALUE = "fecha:desc";

export const CLIENT_FOCUS_OPTIONS = [
  { value: "todos", label: "Todos los clientes" },
  { value: "contickets", label: "Con tickets" },
  { value: "abiertos", label: "Con tickets abiertos" },
  { value: "sintickets", label: "Sin tickets" },
];

/** Cualquier dirección que no sea «desc» se toma como ascendente. */
export function parseClientSortValue(value: string): { key: ClientSortKey; dir: "asc" | "desc" } {
  const [rawKey, rawDir] = value.split(":");
  return { key: rawKey as ClientSortKey, dir: rawDir === "desc" ? "desc" : "asc" };
}

export const CHIP_TO_STATUS: Record<ClientChipKey, string | undefined> = {
  todos: undefined,
  activos: "activos",
  inactivos: "inactivos",
  sinVendedor: "sinvendedor",
};

export const CHIP_KEYS = Object.keys(CHIP_TO_STATUS) as ClientChipKey[];

// El tipo es una clasificación, no un estado: todas las variantes van en tono neutro.
export const TYPE_OPTIONS = [
  { value: "todos", label: "Todos los tipos" },
  { value: "Distribuidor", label: "Distribuidor" },
  { value: "Mayorista", label: "Mayorista" },
  { value: "Detallista", label: "Detallista" },
  { value: "Institucional", label: "Institucional" },
];

export const TYPE_KEYS = TYPE_OPTIONS.map((option) => option.value);

export interface SalesRep {
  id: number;
  name: string;
}

export function salesRepName(reps: readonly SalesRep[], id: number | null): string | null {
  if (id === null) return null;
  return reps.find((rep) => rep.id === id)?.name ?? null;
}

/** Qué se muestra en la columna de contactos: cuántos hay, que hay datos en la ficha, o ninguno. */
export function contactsCellKind(
  client: Pick<Client, "contactCount" | "contactPersonName" | "phone" | "email">,
): "count" | "inFile" | "none" {
  if (client.contactCount > 0) return "count";
  return client.contactPersonName || client.phone || client.email ? "inFile" : "none";
}

export function bulkReassignDetail(count: number): string {
  return `${count} ${count === 1 ? "cliente actualizado" : "clientes actualizados"}`;
}
