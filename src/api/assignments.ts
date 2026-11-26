import { apiRequest } from "./client";
import type { MyAssignmentsResponse } from "../types/assignments";

export const assignmentsApi = {
  /** Lo asignado a quien consulta; `done` trae lo cerrado o completado en vez de lo pendiente. */
  mine: (done = false) =>
    apiRequest<MyAssignmentsResponse>(`/api/assignments/mine${done ? "?done=true" : ""}`),
};
