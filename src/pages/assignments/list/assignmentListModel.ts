import type { AssignmentCounts, AssignmentItem } from "../../../types/assignments";

export const ASSIGNMENT_VIEWS = ["todos", "tickets", "tareas"] as const;
export const ASSIGNMENT_STATES = ["pendientes", "vencidas", "terminadas"] as const;
export const ASSIGNMENT_PAGE_SIZES = [10, 25, 50] as const;

export type AssignmentView = (typeof ASSIGNMENT_VIEWS)[number];
export type AssignmentState = (typeof ASSIGNMENT_STATES)[number];

/** Pestañas de la barra, cada una con la cifra que le corresponde. */
export const VIEW_TABS: { key: AssignmentView; label: string; countKey: keyof AssignmentCounts }[] = [
  { key: "todos", label: "Todos", countKey: "all" },
  { key: "tickets", label: "Tickets", countKey: "tickets" },
  { key: "tareas", label: "Tareas", countKey: "tasks" },
];

/** Etiquetas de estado de la cabecera. */
export const STATE_CHIPS = [
  {
    key: "pendientes",
    countKey: "pending",
    singular: "pendiente",
    plural: "pendientes",
    tone: "neutral",
    title: "Lo que sigue abierto",
  },
  {
    key: "vencidas",
    countKey: "overdue",
    singular: "vencida",
    plural: "vencidas",
    tone: "red",
    title: "Pendiente con la fecha límite pasada",
  },
  {
    key: "terminadas",
    countKey: "done",
    singular: "terminada",
    plural: "terminadas",
    tone: "emerald",
    title: "Tickets cerrados y tareas completadas o canceladas",
  },
] as const;

/** Qué se cuenta en el pie de la tabla. */
export const VIEW_NOUNS: Record<AssignmentView, { noun: string; singular: string }> = {
  todos: { noun: "asignaciones", singular: "asignación" },
  tickets: { noun: "tickets", singular: "ticket" },
  tareas: { noun: "tareas", singular: "tarea" },
};

export type AssignmentDir = "asc" | "desc";

/** Sin sentido elegido: lo pendiente va por asignación reciente (la columna de fecha no manda) y lo terminado, por cierre reciente. */
export function defaultDir(state: AssignmentState): AssignmentDir | null {
  return state === "terminadas" ? "desc" : null;
}

/** El orden por fecha límite recorre ascendente, descendente y vuelve a lo recién asignado. */
export function nextDir(state: AssignmentState, dir: AssignmentDir | null): AssignmentDir | "" {
  if (state === "terminadas") return dir === "asc" ? "desc" : "asc";
  return dir === null ? "asc" : dir === "asc" ? "desc" : "";
}

export function assignmentPath(item: Pick<AssignmentItem, "kind" | "ticketId">): string {
  return item.kind === "ticket" ? `/tickets/${item.ticketId}` : `/tickets/${item.ticketId}?tab=tareas`;
}

export function emptyTitle(view: AssignmentView, state: AssignmentState): string {
  const what = view === "tickets" ? "tickets" : view === "tareas" ? "tareas" : "asignaciones";
  const ending = view === "tickets" ? "os" : "as";
  if (state === "terminadas") return `Todavía no tienes ${what} terminad${ending}.`;
  if (state === "vencidas") return `No tienes ${what} vencid${ending}.`;
  return `No tienes ${what} pendientes.`;
}
