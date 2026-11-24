import { Check, Minus, Pause, Timer, TriangleAlert, type LucideIcon } from "lucide-react";
import { formatActivityDate, formatSlaRemaining } from "../../../lib/format";
import type { TicketListItemResponse } from "../../../types/api";

export type SlaTone = ReturnType<typeof formatSlaRemaining>["tone"];

// Escala: 10 rótulo · 11 chip · 12.5 dato · 15 asunto; espaciado en múltiplos de 4: 16 marco · 12 secciones · 4.

/** Geometría única de toda insignia: mismo alto, radio, relleno y cuerpo de letra. */
export const CHIP =
  "inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] border px-1.5 font-heading text-[11px] font-semibold leading-none tabular-nums";

/** Fondo y filete de un mosaico o píldora; el tono solo se enciende cuando algo pide atención. */
export const TILE_TONE = {
  none: "bg-canvas/60 ring-line-soft",
  warn: "bg-amber-50/70 ring-amber-200/70",
  danger: "bg-red-50/70 ring-red-200/70",
};

export const normalize = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export const PRIORITY: Record<string, { level: number; bar: string; text: string }> = {
  emergencia: { level: 4, bar: "bg-red-600", text: "font-semibold text-red-700" },
  alta: { level: 3, bar: "bg-amber-500", text: "font-semibold text-amber-800" },
  normal: { level: 2, bar: "bg-zinc-500", text: "font-medium text-ink" },
  baja: { level: 1, bar: "bg-zinc-400", text: "font-medium text-subtle" },
};

export const SLA_TEXT: Record<SlaTone, string> = {
  overdue: "font-semibold text-red-700",
  warning: "font-semibold text-amber-800",
  ok: "font-medium text-ink",
  paused: "font-medium text-subtle",
  completed: "font-semibold text-emerald-700",
};

export const SLA_MARK: Record<SlaTone, { icon: LucideIcon; className: string }> = {
  overdue: { icon: TriangleAlert, className: "text-red-600" },
  warning: { icon: Timer, className: "text-amber-600" },
  ok: { icon: Timer, className: "text-faint" },
  paused: { icon: Pause, className: "text-faint" },
  completed: { icon: Check, className: "text-emerald-600" },
};

export function slaLabel(text: string) {
  if (text === "Sin SLA") return "Sin compromiso";
  if (text === "Cancelado") return "Sin SLA";
  return text;
}

/** La ruta llega como «Padre / Hijo (Sede)»: separa la sede, y de la ruta el último tramo, que es el que distingue. */
export function splitDepartment(path: string | null) {
  if (!path) return null;
  const match = /^(.*?)\s*\(([^()]+)\)$/.exec(path);
  const route = (match ? match[1] : path).split(" / ");
  return {
    leaf: route[route.length - 1],
    parent: route.slice(0, -1).join(" / ") || null,
    sede: match ? match[2].trim() : null,
  };
}

export type PriorityTone = "danger" | "warn" | "none";

/** Lo que la tarjeta completa y la compacta calculan del ticket. */
export function deriveTicketCard(t: TicketListItemResponse, department: string | null) {
  const sla = formatSlaRemaining(t.resolutionDueAt, Boolean(t.pausedAt), t.status, t.closedAt);
  const noSla = sla.text === "Sin SLA" || sla.text === "Cancelado";
  const priorityKey = normalize(t.priority);
  const priorityTone: PriorityTone = priorityKey === "emergencia" ? "danger" : priorityKey === "alta" ? "warn" : "none";

  return {
    sla,
    noSla,
    SlaIcon: noSla ? Minus : SLA_MARK[sla.tone].icon,
    activity: formatActivityDate(t.lastActivityAt),
    client: t.clientName && t.clientName !== "Sin cliente" ? t.clientName : null,
    clientCode: t.clientCode && t.clientCode !== "-" ? t.clientCode : null,
    topic: t.topicName?.trim() ? t.topicName : null,
    dept: splitDepartment(department),
    priority: PRIORITY[priorityKey] ?? PRIORITY.normal,
    readOnly: t.accessLevel === "readOnly",
    priorityTone,
  };
}

export type TicketCardView = ReturnType<typeof deriveTicketCard>;
