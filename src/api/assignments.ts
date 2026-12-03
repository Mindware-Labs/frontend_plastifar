import { apiRequest, toQuery } from "./client";
import type { MyAssignmentsResponse } from "../types/assignments";

export interface AssignmentQuery {
  page: number;
  pageSize: number;
  view?: "todos" | "tickets" | "tareas";
  state?: "pendientes" | "vencidas" | "terminadas";
  search?: string;
  dir?: "asc" | "desc";
}

export const assignmentsApi = {
  /** Una página de lo asignado a quien consulta. */
  mine: (query: AssignmentQuery) =>
    apiRequest<MyAssignmentsResponse>(`/api/assignments/mine${toQuery({ ...query })}`),

  unread: () => apiRequest<{ total: number }>("/api/assignments/unread"),

  markSeen: (ticketId: number, kind: "ticket" | "task") =>
    apiRequest<{ total: number }>("/api/assignments/seen", { method: "POST", body: JSON.stringify({ ticketId, kind }) }),
};
