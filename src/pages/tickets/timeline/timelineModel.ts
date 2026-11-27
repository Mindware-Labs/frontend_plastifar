import type { TicketDetailResponse, TicketEventResponse, TicketMessageResponse } from "../../../types/api";

export type TimelineItem =
  | { kind: "message"; data: TicketMessageResponse; createdAt: string }
  | { kind: "event"; data: TicketEventResponse; createdAt: string };

export type TicketDetailTab = "datos" | "conversacion" | "tareas" | "notas" | "formularios" | "reclamacion";

export type TimelineFilter = "all" | "messages" | "events";
export type TimelineSortOrder = "asc" | "desc";

/** Registro con su número de paso, fijo por orden cronológico aunque la vista se invierta. */
export type NumberedTimelineItem = TimelineItem & { stepNumber: number };

export interface TimelineDayGroup {
  dayKey: string;
  dayLabel: string;
  items: NumberedTimelineItem[];
}

export function getDayKey(dateStr: string): string {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "unknown";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function formatDayHeader(dateStr: string, now: Date = new Date()): string {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "Fecha desconocida";
  const isToday = d.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = d.toDateString() === yesterday.toDateString();

  const formatted = d.toLocaleDateString("es-419", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });

  const capitalized = formatted.charAt(0).toUpperCase() + formatted.slice(1);
  if (isToday) return `Hoy · ${capitalized}`;
  if (isYesterday) return `Ayer · ${capitalized}`;
  return capitalized;
}

export function formatTimeOnly(dateStr: string): string {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("es-419", { hour: "2-digit", minute: "2-digit" });
}

export function numberChronologically(timeline: readonly TimelineItem[]): NumberedTimelineItem[] {
  return [...timeline]
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((item, index) => ({ ...item, stepNumber: index + 1 }));
}

export function filterTimeline<T extends TimelineItem>(items: readonly T[], filter: TimelineFilter): T[] {
  return items.filter((item) => {
    if (filter === "messages") return item.kind === "message";
    if (filter === "events") return item.kind === "event";
    return true;
  });
}

/** Agrupa por día en el orden recibido; cada grupo se rotula con la fecha de su primer registro. */
export function groupByDay(items: readonly NumberedTimelineItem[], now: Date = new Date()): TimelineDayGroup[] {
  const groups: TimelineDayGroup[] = [];
  for (const item of items) {
    const key = getDayKey(item.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.dayKey === key) last.items.push(item);
    else groups.push({ dayKey: key, dayLabel: formatDayHeader(item.createdAt, now), items: [item] });
  }
  return groups;
}

const isInternalNote = (item: TimelineItem) => item.kind === "message" && item.data.direction.toLowerCase() === "interna";

export function timelineCounts(timeline: readonly TimelineItem[]) {
  const messages = timeline.filter((item) => item.kind === "message").length;
  return { messages, events: timeline.length - messages, internalNotes: timeline.filter(isInternalNote).length };
}

export type BadgeTone = "slate" | "neutral" | "amber" | "red" | "green";
export type EventIconKey =
  | "check"
  | "alert"
  | "clock"
  | "plus"
  | "workflow"
  | "user-check"
  | "tag"
  | "check-circle"
  | "rotate"
  | "form"
  | "mail"
  | "note"
  | "edit";

export interface EventPresentation {
  isBreach: boolean;
  isCreated: boolean;
  isStatusChange: boolean;
  isAssign: boolean;
  isPriority: boolean;
  nodeStyle: string;
  icon: EventIconKey;
  /** Trazo del icono del nodo. */
  iconStroke: number;
  badgeTone: BadgeTone;
  badgeLabel: string;
}

interface TopicLook {
  title: RegExp;
  nodeStyle: string;
  icon: EventIconKey;
  badgeTone: BadgeTone;
  badgeLabel: string;
}

const FORM_STYLE = "border-indigo-400 bg-indigo-50 text-indigo-700";
const MAIL_STYLE = "border-sky-400 bg-sky-50 text-sky-700";
const EDIT_STYLE = "border-zinc-400 bg-zinc-50 text-zinc-700";

const topic = (title: RegExp, nodeStyle: string, icon: EventIconKey, badgeLabel: string, badgeTone: BadgeTone = "neutral") => ({
  title,
  nodeStyle,
  icon,
  badgeLabel,
  badgeTone,
});

/** Entradas que se reconocen por su título porque comparten el tipo genérico de evento. */
const TOPICS: readonly TopicLook[] = [
  topic(/^Reclamación/, FORM_STYLE, "form", "Reclamación"),
  topic(/^Retiro de mercancía/, FORM_STYLE, "form", "Retiro de mercancía"),
  topic(/^Discrepancia/, FORM_STYLE, "form", "Discrepancia"),
  topic(/^HCA /, FORM_STYLE, "form", "HCA"),
  topic(/^(Nota interna|Respuesta a una nota)/, "border-amber-400 bg-amber-100 text-amber-800", "note", "Nota interna", "amber"),
  topic(/^(Respuesta al cliente|Correo|El correo|El cliente marcó|No se pudo enviar el correo)/, MAIL_STYLE, "mail", "Correo"),
  topic(/^Motivo /, EDIT_STYLE, "edit", "Motivo"),
  topic(/^Asunto /, EDIT_STYLE, "edit", "Asunto"),
  topic(/^Departamento /, EDIT_STYLE, "edit", "Departamento"),
  topic(/^(Línea de producto|Productos)/, EDIT_STYLE, "edit", "Productos"),
  topic(/^(Cliente|Contacto) del ticket/, EDIT_STYLE, "edit", "Cliente"),
  topic(/^Plazos de SLA/, "border-amber-400 bg-amber-50 text-amber-700", "clock", "Plazos SLA", "amber"),
];

/** Color, icono y etiqueta del nodo según el tipo de evento y su título; el incumplimiento de SLA manda sobre todo. */
export function eventPresentation(
  event: Pick<TicketEventResponse, "eventType" | "details"> & Partial<Pick<TicketEventResponse, "newValue">>,
): EventPresentation {
  const type = event.eventType;
  const matched = TOPICS.find((entry) => entry.title.test(event.details ?? ""));
  const flags = {
    isBreach: type === "SlaBreached" || Boolean(event.details?.toLowerCase().includes("incumplimiento de sla")),
    isCreated: type === "Created" && !matched,
    isStatusChange: type === "StatusChanged",
    isAssign: type === "Assigned" || type === "Reassigned",
    isPriority: type === "PriorityChanged",
  };
  const look = (nodeStyle: string, icon: EventIconKey, iconStroke: number, badgeTone: BadgeTone, badgeLabel: string) => ({
    ...flags,
    nodeStyle,
    icon,
    iconStroke,
    badgeTone,
    badgeLabel,
  });

  if (flags.isBreach) return look("border-brand-red bg-red-50 text-brand-red", "alert", 2.5, "red", "Incumplimiento SLA");
  if (type === "SlaWarning") return look("border-amber-400 bg-amber-50 text-amber-700", "clock", 2.5, "amber", "Alerta SLA");
  if (matched) return look(matched.nodeStyle, matched.icon, 2.25, matched.badgeTone, matched.badgeLabel);
  if (flags.isCreated) return look("border-emerald-500 bg-emerald-50 text-emerald-600", "plus", 2.5, "green", "Creación");
  if (flags.isStatusChange) {
    return look("border-blue-400 bg-blue-50 text-blue-600", "workflow", 2.25, "neutral", "Cambio de Estado");
  }
  if (flags.isAssign) {
    return look(
      "border-violet-400 bg-violet-50 text-violet-600",
      "user-check",
      2.25,
      "neutral",
      type === "Reassigned" ? "Reasignación" : "Asignación",
    );
  }
  if (flags.isPriority) return look("border-amber-400 bg-amber-50 text-amber-600", "tag", 2.25, "amber", "Prioridad");
  if (type === "Closed") {
    if (event.newValue === "Cancelado") return look("border-zinc-500 bg-zinc-100 text-zinc-700", "alert", 2.5, "slate", "Cancelación");
    const label = event.newValue === "Cerrado" ? "Cierre" : "Resolución";
    return look("border-emerald-600 bg-emerald-100 text-emerald-800", "check-circle", 2.5, "green", label);
  }
  if (type === "Reopened") return look("border-orange-500 bg-orange-50 text-orange-600", "rotate", 2.5, "amber", "Reapertura");
  if (type === "TaskCreated" || type === "TaskCompleted" || type === "TaskUpdated") {
    return look("border-teal-500 bg-teal-50 text-teal-700", "check", 2.5, "neutral", "Tarea");
  }
  return look("border-zinc-300 bg-zinc-50 text-zinc-600", "check", 2.75, "slate", "Evento");
}

export type MessageIconKey = "user" | "lock" | "send" | "mail";

export interface MessagePresentation {
  author: string;
  isOrigin: boolean;
  nodeStyle: string;
  icon: MessageIconKey;
  badgeTone: "slate" | "amber" | "green";
  badgeLabel: string;
  cardClass: string;
}

/** Autor, nodo y etiqueta de un mensaje: nota interna, respuesta del equipo, origen o cliente. */
export function messagePresentation(
  message: Pick<TicketMessageResponse, "direction" | "isOrigin" | "authorContactName" | "authorStaffName">,
  ticket: Pick<TicketDetailResponse, "requesterName" | "clientName" | "channel">,
  originLabel: string,
): MessagePresentation {
  const direction = message.direction.toLowerCase();
  const isInternal = direction === "interna";
  const isOutbound = direction === "saliente";
  const isOrigin = Boolean(message.isOrigin);
  const author = isOrigin
    ? (message.authorContactName ?? ticket.requesterName ?? ticket.clientName ?? message.authorStaffName ?? "Cliente")
    : (message.authorStaffName ?? message.authorContactName ?? ticket.requesterName ?? "Remitente");
  const cardClass = isOrigin
    ? "border-emerald-200/90 bg-emerald-50/20"
    : isInternal
      ? "border-amber-200/80 bg-amber-50/30"
      : isOutbound
        ? "border-zinc-200/90 bg-zinc-50/40"
        : "border-zinc-200/90 bg-white";
  const base = { author, isOrigin, cardClass };

  if (isInternal) {
    return { ...base, nodeStyle: "border-amber-400 bg-amber-100 text-amber-800", icon: "lock", badgeTone: "amber", badgeLabel: "Nota interna" };
  }
  if (isOutbound) {
    return { ...base, nodeStyle: "border-zinc-900 bg-zinc-900 text-white", icon: "send", badgeTone: "slate", badgeLabel: "Respuesta del equipo" };
  }
  if (isOrigin) {
    return {
      ...base,
      nodeStyle: "border-emerald-500 bg-emerald-50 text-emerald-700",
      icon: ticket.channel.toLowerCase() === "correo" ? "mail" : "user",
      badgeTone: "green",
      badgeLabel: originLabel,
    };
  }
  return { ...base, nodeStyle: "border-zinc-300 bg-zinc-50 text-zinc-700", icon: "user", badgeTone: "slate", badgeLabel: "Cliente" };
}
