import { useEffect, useEffectEvent, useState, type Dispatch, type SetStateAction } from "react";
import { ApiError } from "../../../api/client";
import { tasksApi } from "../../../api/tasks";
import { ticketsApi } from "../../../api/tickets";
import type { TicketDetailResponse } from "../../../types/api";
import type { TaskDetail } from "../../../types/tasks";

const LOAD_ERROR = "No se pudieron cargar los formularios de la tarea";

interface UseTaskFormTicketOptions {
  id: number;
  task: TaskDetail | null;
  setTask: Dispatch<SetStateAction<TaskDetail | null>>;
  /** Sin permiso para ningún formulario no se precarga el ticket. */
  canReadForms: boolean;
}

/** Ticket interno que aloja los formularios PF-FOR de la tarea: se crea si falta y se precarga junto con la tarea. */
export function useTaskFormTicket({ id, task, setTask, canReadForms }: UseTaskFormTicketOptions) {
  const [formTicket, setFormTicket] = useState<TicketDetailResponse | null>(null);
  const [formTicketError, setFormTicketError] = useState<string | null>(null);

  const refreshFormTicket = ({ force = false }: { force?: boolean } = {}) => {
    if (!Number.isFinite(id)) return Promise.resolve();

    const linkedTicketId = task?.ticketId ?? null;
    if (!force && linkedTicketId != null && formTicket?.id === linkedTicketId) {
      return Promise.resolve();
    }
    if (formTicket == null) setFormTicketError(null);

    const ensureLinkedTicket = () =>
      tasksApi.ensureFormTicket(id).then((ensured) => {
        setTask((prev) =>
          prev && prev.ticketId !== ensured.ticketId
            ? { ...prev, ticketId: ensured.ticketId, ticketNumber: ensured.ticketNumber }
            : prev,
        );
        return ensured.ticketId;
      });

    const resolveTicketId = (): Promise<number> => {
      if (linkedTicketId != null) return Promise.resolve(linkedTicketId);
      return ensureLinkedTicket();
    };

    // Si el ticket enlazado ya no existe, se pide uno nuevo y se reintenta una vez.
    const loadTicketDetail = (ticketId: number) =>
      ticketsApi.getById(ticketId).catch(async (err) => {
        if (linkedTicketId != null && err instanceof ApiError && err.status === 404) {
          const freshId = await ensureLinkedTicket();
          return ticketsApi.getById(freshId);
        }
        throw err;
      });

    return resolveTicketId()
      .then(loadTicketDetail)
      .then(setFormTicket)
      .catch((err) => {
        setFormTicket(null);
        setFormTicketError(err instanceof ApiError ? err.message : LOAD_ERROR);
      });
  };

  const taskId = task?.id;
  const departmentId = task?.departmentId;
  const linkedTicketId = task?.ticketId;
  const formTicketId = formTicket?.id;
  const prefetch = useEffectEvent(() => {
    if (canReadForms) void refreshFormTicket();
  });
  // Se precarga en cuanto hay tarea (sin esperar a abrir la pestaña) y otra vez si cambia el ticket enlazado.
  useEffect(() => {
    if (taskId === undefined) return;
    prefetch();
  }, [id, taskId, departmentId, linkedTicketId, formTicketId]);

  return { formTicket, formTicketError, refreshFormTicket };
}
