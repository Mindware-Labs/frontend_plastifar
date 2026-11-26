/** Ticket asignado a quien consulta, de cualquier departamento (GET /api/assignments/mine). */
export interface AssignedTicketItem {
  id: number;
  number: string;
  subject: string;
  status: string;
  priority: string;
  departmentName: string;
  clientName: string;
  resolutionDueAt: string | null;
  closedAt: string | null;
  lastActivityAt: string;
}

/** Tarea de ticket asignada a quien consulta. */
export interface AssignedTicketTaskItem {
  id: number;
  title: string;
  status: string;
  dueDate: string | null;
  completedAt: string | null;
  createdAt: string;
  ticketId: number;
  ticketNumber: string;
  ticketSubject: string;
  departmentName: string;
  createdByName: string | null;
}

export interface MyAssignmentsResponse {
  tickets: AssignedTicketItem[];
  tasks: AssignedTicketTaskItem[];
}
