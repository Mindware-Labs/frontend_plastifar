import type { InternalNoteThreadItem } from "../../../components/notes/InternalNoteThread";
import type { TicketDetailResponse, TicketMessageResponse } from "../../../types/api";
import type { TicketDetailTab, TimelineItem } from "../TicketTimelineSheet";

const DETAIL_TABS: readonly TicketDetailTab[] = ["datos", "conversacion", "tareas", "notas", "formularios", "reclamacion"];

export function isTicketDetailTab(value: string | null): value is TicketDetailTab {
  return value !== null && (DETAIL_TABS as readonly string[]).includes(value);
}

const byDate = (a: { createdAt: string }, b: { createdAt: string }) =>
  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

const isInternal = (m: TicketMessageResponse) => m.direction.toLowerCase() === "interna";

export interface TicketMessageGroups {
  originMessage: TicketMessageResponse | undefined;
  clientThread: TicketMessageResponse[];
  internalNotes: TicketMessageResponse[];
}

/** Ordena los mensajes por fecha y separa el hilo con el cliente de las notas internas. */
export function splitTicketMessages(messages: readonly TicketMessageResponse[]): TicketMessageGroups {
  const sorted = [...messages].sort(byDate);
  return {
    originMessage: sorted.find((m) => m.isOrigin) ?? sorted[0],
    clientThread: sorted.filter((m) => !isInternal(m)),
    internalNotes: sorted.filter(isInternal),
  };
}

export function buildTicketTimeline(ticket: Pick<TicketDetailResponse, "messages" | "events">): TimelineItem[] {
  return [
    ...ticket.messages.map((m): TimelineItem => ({ kind: "message", data: m, createdAt: m.createdAt })),
    ...ticket.events.map((e): TimelineItem => ({ kind: "event", data: e, createdAt: e.createdAt })),
  ].sort(byDate);
}

export function toInternalNoteThreadItems(notes: readonly TicketMessageResponse[]): InternalNoteThreadItem[] {
  return notes.map((message) => ({
    id: message.id,
    parentId: message.parentId ?? null,
    authorStaffId: message.authorStaffId ?? 0,
    authorName: message.authorStaffName ?? "Equipo",
    body: message.bodyText?.trim() || message.bodyHtml?.replace(/<[^>]+>/g, " ").trim() || "",
    createdAt: message.createdAt,
  }));
}

export interface TicketStatusFlags {
  isSolucionado: boolean;
  isCancelado: boolean;
  isCerrado: boolean;
  isClosed: boolean;
}

export function getTicketStatusFlags(status: string): TicketStatusFlags {
  const norm = status.toLowerCase().trim();
  const isCancelado = norm === "cancelado";
  const isCerrado = norm === "cerrado";
  return {
    isSolucionado: norm === "solucionado" || norm === "solucionada",
    isCancelado,
    isCerrado,
    isClosed: isCancelado || isCerrado,
  };
}

/** Correo al que sale la respuesta: el del contacto y, si falta, el del solicitante. */
export function getTicketRecipientEmail(
  ticket: Pick<TicketDetailResponse, "contactEmail" | "requesterEmail"> | null,
): string | null {
  return ticket?.contactEmail?.trim() || ticket?.requesterEmail?.trim() || null;
}

export function ticketStatusDotClass(ticket: Pick<TicketDetailResponse, "status" | "pausedAt">): string {
  if (ticket.status === "Cerrado" || ticket.status === "Solucionado") return "bg-emerald-500";
  if (ticket.status === "Cancelado") return "bg-zinc-400";
  return ticket.pausedAt ? "bg-amber-500" : "bg-blue-500";
}
