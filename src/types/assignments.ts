/** Ticket o tarea de ticket a cargo de quien consulta (GET /api/assignments/mine). */
export interface AssignmentItem {
  kind: "ticket" | "task";
  /** Id del ticket o de la tarea, según `kind`. */
  id: number;
  ticketId: number;
  ticketNumber: string;
  ticketSubject: string;
  /** Asunto del ticket o título de la tarea. */
  title: string;
  status: string;
  /** Solo los tickets tienen prioridad. */
  priority: string | null;
  departmentName: string;
  clientName: string | null;
  /** Quién asignó la tarea; los tickets no lo traen. */
  createdByName: string | null;
  dueAt: string | null;
  finishedAt: string | null;
  isOverdue: boolean;
  assignedAt: string;
  /** Pendiente y todavía sin abrir. */
  isNew: boolean;
  createdAt: string;
}

/** Pendientes, vencidas y terminadas de la pestaña; total, tickets y tareas del estado elegido. */
export interface AssignmentCounts {
  pending: number;
  overdue: number;
  done: number;
  all: number;
  tickets: number;
  tasks: number;
}

export interface MyAssignmentsResponse {
  items: AssignmentItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  counts: AssignmentCounts;
}
