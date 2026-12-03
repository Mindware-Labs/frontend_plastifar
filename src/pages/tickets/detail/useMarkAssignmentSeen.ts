import { useEffect } from "react";
import { assignmentsApi } from "../../../api/assignments";

/** Abrir la ficha da por vista la asignación del ticket; abrir su pestaña Tareas, las de sus tareas. */
export function useMarkAssignmentSeen(ticketId: number | null, tasksOpen: boolean) {
  useEffect(() => {
    if (!ticketId) return;
    assignmentsApi.markSeen(ticketId, "ticket").catch(() => undefined);
  }, [ticketId]);

  useEffect(() => {
    if (!ticketId || !tasksOpen) return;
    assignmentsApi.markSeen(ticketId, "task").catch(() => undefined);
  }, [ticketId, tasksOpen]);
}
