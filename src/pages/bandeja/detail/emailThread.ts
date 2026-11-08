import type { EmailAttachmentResponse, EmailBodyResponse, EmailThreadMessageResponse } from "../../../types/api";

/** A partir de cuántos mensajes del hilo se puede plegar la lista inferior. */
export const THREAD_HISTORY_COLLAPSE_AT = 4;
/** Cuántas filas se ven con la lista plegada (las más recientes). */
export const THREAD_HISTORY_COLLAPSED_VISIBLE = 2;

/** Color de cada estado de entrega. "Sent" no se muestra: es el estado normal. */
export const DELIVERY_TONE: Record<string, string> = {
  Queued: "text-warn",
  Delivered: "text-brand-green",
  Delayed: "text-warn",
  Bounced: "text-brand-red",
  Complained: "text-brand-red",
  Failed: "text-brand-red",
};

/** Estados que merecen un aviso al abrir el correo, no solo una etiqueta en la tira. */
export const ALERTING_STATUSES = new Set(["Queued", "Bounced", "Complained", "Failed"]);

/** La acotación cuando el correo no se escribió desde aquí. Null si salió de la bandeja. */
export function ticketsNote(message: { direction: string; origin?: string }): string | null {
  if (message.origin !== "Tickets") return null;
  return message.direction === "Outbound"
    ? "Esta respuesta se envió desde el módulo de tickets."
    : "El cliente responde a un correo que se envió desde el módulo de tickets.";
}

const BADGE_CLASS = "bg-zinc-100/80 text-zinc-600 border border-zinc-200/60";

export type ThreadBadgeType = "inbound" | "reply" | "forward";

/** Recibido, respuesta nuestra («Re:») o envío nuevo. */
export function getThreadMessageBadge(message: { direction: string; subject?: string }): {
  type: ThreadBadgeType;
  label: string;
  className: string;
} {
  if (message.direction !== "Outbound") return { type: "inbound", label: "Recibido", className: BADGE_CLASS };
  const isReply = (message.subject ?? "").trim().toLowerCase().startsWith("re:");
  return isReply
    ? { type: "reply", label: "Respuesta", className: BADGE_CLASS }
    : { type: "forward", label: "Enviado", className: BADGE_CLASS };
}

const QUOTE_PREFIXES = [">", "On ", "El ", "De:", "From:", "Sent:", "Para:", "To:"];

/** Primera línea con contenido propio del mensaje, sin citas ni cabeceras; si no hay, el asunto. */
export function cleanSnippet(text: string | null | undefined, fallbackSubject?: string | null): string {
  if (!text) return fallbackSubject || "";
  const first =
    text
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l && !QUOTE_PREFIXES.some((prefix) => l.startsWith(prefix))) ?? "";
  return first.replace(/\s+/g, " ").trim() || fallbackSubject || "";
}

/** Con quién se habla en la fila del hilo y, si es nuestro, quién lo escribió cuando no coincide. */
export function threadRowPeople(message: EmailThreadMessageResponse): { contactName: string; authorNote: string | null } {
  const contactName =
    message.direction === "Outbound"
      ? message.toEmails.join(", ") || message.fromEmail || message.authorName
      : (message.fromName ?? message.fromEmail);
  const authorNote =
    message.direction === "Outbound" && message.authorName && message.authorName !== contactName ? message.authorName : null;
  return { contactName, authorNote };
}

/** Filas visibles del historial: con muchos mensajes y plegado, solo las más recientes. */
export function threadHistoryView<T>(others: T[], expanded: boolean) {
  const collapsible = others.length >= THREAD_HISTORY_COLLAPSE_AT;
  return {
    collapsible,
    hiddenCount: Math.max(0, others.length - THREAD_HISTORY_COLLAPSED_VISIBLE),
    visible: collapsible && !expanded ? others.slice(-THREAD_HISTORY_COLLAPSED_VISIBLE) : others,
  };
}

/** El hilo trae solo un extracto: hace falta pedir el cuerpo si hay HTML o texto recortado y aún no vino. */
export function needsFullBody(message: Pick<EmailThreadMessageResponse, "bodyHtml" | "hasHtml" | "textTruncated">): boolean {
  return !message.bodyHtml && Boolean(message.hasHtml || message.textTruncated);
}

export type FetchedBody = EmailBodyResponse | "error" | undefined;

/** Qué mostrar del mensaje abierto: lo que trae el hilo o, si se pidió, el cuerpo completo. */
export function openMessageContent(message: EmailThreadMessageResponse, fetched: FetchedBody) {
  const loaded = fetched && fetched !== "error" ? fetched : null;
  const needsBody = needsFullBody(message);
  return {
    loading: needsBody && fetched === undefined,
    failed: needsBody && fetched === "error",
    html: message.bodyHtml ?? loaded?.bodyHtml ?? null,
    text: loaded?.bodyText ?? message.bodyText ?? "",
    attachments: (loaded?.attachments ?? message.attachments ?? []) as EmailAttachmentResponse[],
  };
}
