import { ListTodo, Ticket } from "lucide-react";
import { formatDayOfInstant, formatTime } from "../../../lib/dates";
import type { AssignmentItem } from "../../../types/assignments";
import { TaskStatusCell } from "../../tasks/taskCells";
import { StatusCell } from "../../tickets/ticketCells";

/** Icono que distingue un ticket de una tarea; el nombre va como texto para lectores de pantalla. */
export function KindMark({ kind }: { kind: AssignmentItem["kind"] }) {
  const isTicket = kind === "ticket";
  const Icon = isTicket ? Ticket : ListTodo;
  return (
    <span
      title={isTicket ? "Ticket" : "Tarea"}
      className={`flex size-7 shrink-0 items-center justify-center rounded-lg border ${
        isTicket ? "border-red-200/70 bg-red-50 text-brand-red" : "border-zinc-200 bg-zinc-50 text-zinc-500"
      }`}
    >
      <Icon aria-hidden className="size-3.5" />
      <span className="sr-only">{isTicket ? "Ticket" : "Tarea"}</span>
    </span>
  );
}

export function AssignmentStatusCell({ item }: { item: AssignmentItem }) {
  return item.kind === "ticket" ? <StatusCell status={item.status} /> : <TaskStatusCell status={item.status} />;
}

/** Fecha límite, marcada si ya pasó; en las terminadas, cuándo se cerraron o completaron. */
export function AssignmentDate({ item, done }: { item: AssignmentItem; done: boolean }) {
  const value = done ? item.finishedAt : item.dueAt;
  if (!value) return <span className="text-[12px] text-zinc-400">{done ? "—" : "Sin fecha límite"}</span>;
  return (
    <span className={`block whitespace-nowrap tabular-nums ${item.isOverdue ? "font-medium text-red-700" : "text-zinc-600"}`}>
      <span className="block text-[12.5px]">{formatDayOfInstant(value)}</span>
      <span className={`block text-[11px] ${item.isOverdue ? "" : "text-faint"}`}>
        {formatTime(value)}
        {item.isOverdue && (item.kind === "ticket" ? " · Vencido" : " · Vencida")}
      </span>
    </span>
  );
}
