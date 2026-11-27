
export type TicketOriginFilter = "plastifar" | "legacy";

export const TICKETS_LIST_ROUTES = {
  actuales: "/tickets",
  historico: "/tickets/historico",
} as const;

export function ticketOriginFromPath(pathname: string): TicketOriginFilter {
  return pathname.startsWith(TICKETS_LIST_ROUTES.historico) ? "legacy" : "plastifar";
}

const LAST_LIST_KEY = "plf.tickets.last-list";

export function rememberTicketsList(pathname: string) {
  try {
    sessionStorage.setItem(LAST_LIST_KEY, ticketOriginFromPath(pathname));
  } catch {
    /* sin almacenamiento: se vuelve a Actuales */
  }
}

/** Listado (Actuales o Histórico) desde el que se abrió la ficha. */
export function lastTicketsListRoute(): string {
  try {
    if (sessionStorage.getItem(LAST_LIST_KEY) === "legacy") return TICKETS_LIST_ROUTES.historico;
  } catch {
    /* sin almacenamiento: se vuelve a Actuales */
  }
  return TICKETS_LIST_ROUTES.actuales;
}

/** Estado de navegación con el que una ficha sabe que se abrió desde Asignaciones, y a qué vista volver. */
export function fromAssignmentsState(listUrl: string) {
  return { plfBackTo: listUrl };
}

/** A dónde vuelve la ficha: a la vista de Asignaciones de la que se vino o, si no, al último listado de tickets. */
export function ticketBackTarget(state: unknown): { to: string; label: string } {
  const from = (state as { plfBackTo?: unknown } | null)?.plfBackTo;
  if (typeof from === "string" && /^\/asignaciones(\?|$)/.test(from)) return { to: from, label: "Volver a Asignaciones" };
  return { to: lastTicketsListRoute(), label: "Volver al listado de tickets" };
}

const TICKET_DETAIL_RESERVED_SLUGS = {
  historico: TICKETS_LIST_ROUTES.historico,
  motivos: "/tickets/motivos",
  veredictos: "/tickets/veredictos",
} as const;

/** Slugs de listado que no deben interpretarse como id de ticket en /tickets/:id. */
export function ticketDetailReservedRedirect(pathSegment: string | undefined): string | null {
  if (!pathSegment) return null;
  const key = pathSegment.toLowerCase() as keyof typeof TICKET_DETAIL_RESERVED_SLUGS;
  return TICKET_DETAIL_RESERVED_SLUGS[key] ?? null;
}

export function parseTicketDetailId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return id > 0 ? id : null;
}
