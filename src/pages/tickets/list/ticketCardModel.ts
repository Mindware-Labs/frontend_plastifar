import { Check, Pause, Timer, TriangleAlert, type LucideIcon } from "lucide-react";
import type { formatSlaRemaining } from "../../../lib/format";

export type SlaTone = ReturnType<typeof formatSlaRemaining>["tone"];

// Escala: 10 rótulo · 11 chip · 12.5 dato · 15 asunto; espaciado en múltiplos de 4: 16 marco · 12 secciones · 4.

/** Geometría única de toda insignia: mismo alto, radio, relleno y cuerpo de letra. */
export const CHIP =
  "inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] border px-1.5 font-heading text-[11px] font-semibold leading-none tabular-nums";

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

/** El último tramo de la ruta es el que distingue; los superiores quedan en gris y se cortan primero. */
export function splitDepartment(path: string | null) {
  if (!path) return null;
  const parts = path.split(" / ");
  return { leaf: parts[parts.length - 1], parent: parts.slice(0, -1).join(" / ") || null };
}
