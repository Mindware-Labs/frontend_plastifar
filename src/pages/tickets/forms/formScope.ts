import type { TicketDetailResponse } from "../../../types/api";

export type FormScopeKind = "ticket" | "task";

export interface FormScopeInput {
  kind: FormScopeKind;
  ticket: Pick<TicketDetailResponse, "number" | "subject">;
  taskNumber?: string;
  taskTitle?: string;
  standaloneTaskId?: number;
  standaloneTaskStatus?: string;
}

/** Cómo se nombra el anfitrión de los formularios: el ticket o la tarea independiente. */
export interface FormScope {
  kind: FormScopeKind;
  /** «ticket» o «tarea», para el copy en minúscula. */
  label: string;
  /** «Ticket» o «Tarea», para cabeceras. */
  hostKindLabel: string;
  /** Código visible del anfitrión (número de ticket o de tarea). */
  code: string;
  /** Código de la tarea, o «—» si no lo trae. */
  taskCode: string;
  subject: string;
  /** «CÓDIGO · asunto», fijo en los formularios. */
  referenceLabel: string;
  /** Props de anfitrión que reciben los formularios cuando viven en una tarea. */
  hostTaskProps: { hostTaskId?: number; hostTaskStatus?: string };
}

export function buildFormScope(input: FormScopeInput): FormScope {
  const isTask = input.kind === "task";
  const taskCode = input.taskNumber?.trim() || "—";
  const code = isTask ? taskCode : input.ticket.number;
  const subject = isTask ? (input.taskTitle ?? input.ticket.subject) : input.ticket.subject;
  return {
    kind: input.kind,
    label: isTask ? "tarea" : "ticket",
    hostKindLabel: isTask ? "Tarea" : "Ticket",
    code,
    taskCode,
    subject,
    referenceLabel: `${code} · ${subject}`,
    hostTaskProps: isTask ? { hostTaskId: input.standaloneTaskId, hostTaskStatus: input.standaloneTaskStatus } : {},
  };
}

/** En tareas hay una tarjeta más (código de tarea), así que la fila crece a 5 columnas. */
export function summaryKpiGridClass(kind: FormScopeKind): string {
  return `grid grid-cols-2 gap-3 ${kind === "task" ? "sm:grid-cols-2 lg:grid-cols-5" : "sm:grid-cols-4"}`;
}
