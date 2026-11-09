import {
  AlertOctagon,
  AlertTriangle,
  Calendar,
  CalendarDays,
  CalendarRange,
  Clock,
  Flag,
  ListTodo,
  Ticket,
  Timer,
} from "lucide-react";
import type { SlaTimeUnit } from "../../../lib/sla";

export const SLA_TYPE_OPTIONS = [
  { value: "Ticket", label: "Tickets de clientes", icon: Ticket },
  { value: "Tarea", label: "Tareas operativas", icon: ListTodo },
] as const;

export const PRIORITY_OPTIONS = [
  {
    value: "Emergencia",
    label: "Emergencia",
    icon: <AlertOctagon className="h-3.5 w-3.5 text-brand-red shrink-0" />,
  },
  {
    value: "Alta",
    label: "Alta",
    icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />,
  },
  {
    value: "Normal",
    label: "Normal",
    icon: <Flag className="h-3.5 w-3.5 text-blue-500 shrink-0" />,
  },
  {
    value: "Baja",
    label: "Baja",
    icon: <Flag className="h-3.5 w-3.5 text-zinc-400 shrink-0" />,
  },
];

/** Cuatro aperturas y cuatro cierres en pareja (misma separación típica de jornada). */
export const WORKDAY_OPEN_PRESETS = [
  { label: "07:00 a.m.", value: "07:00" },
  { label: "08:00 a.m.", value: "08:00" },
  { label: "08:30 a.m.", value: "08:30" },
  { label: "09:00 a.m.", value: "09:00" },
] as const;

export const WORKDAY_CLOSE_PRESETS = [
  { label: "04:00 p.m.", value: "16:00" },
  { label: "05:00 p.m.", value: "17:00" },
  { label: "05:30 p.m.", value: "17:30" },
  { label: "06:00 p.m.", value: "18:00" },
] as const;

export const TIME_UNIT_OPTIONS: { value: SlaTimeUnit; label: string; icon: React.ReactNode }[] = [
  {
    value: "minutos",
    label: "Minutos",
    icon: <Timer className="h-3.5 w-3.5 text-zinc-500 shrink-0" />,
  },
  {
    value: "horas",
    label: "Horas",
    icon: <Clock className="h-3.5 w-3.5 text-blue-500 shrink-0" />,
  },
  {
    value: "dias",
    label: "Días",
    icon: <Calendar className="h-3.5 w-3.5 text-emerald-500 shrink-0" />,
  },
  {
    value: "semanas",
    label: "Semanas",
    icon: <CalendarDays className="h-3.5 w-3.5 text-purple-500 shrink-0" />,
  },
  {
    value: "meses",
    label: "Meses",
    icon: <CalendarRange className="h-3.5 w-3.5 text-amber-500 shrink-0" />,
  },
];
