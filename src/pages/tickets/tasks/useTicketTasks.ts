import { useEffect, useEffectEvent, useState } from "react";
import { ticketsApi } from "../../../api/tickets";
import { useReceipts } from "../../../context/useReceipts";
import type { TicketTaskAttachmentResponse, TicketTaskCommentResponse, TicketTaskResponse } from "../../../types/api";
import { mergeTaskComment } from "./ticketTasksModel";

interface UseTicketTasksOptions {
  ticketId: number;
  /** Comentario recién agregado desde el panel lateral. */
  latestAddedComment?: { taskId: number; comment: TicketTaskCommentResponse } | null;
  onTasksCountChanged?: (count: number) => void;
  /** Tras crear, completar, reabrir o eliminar, para refrescar el historial. */
  onActivity?: () => void;
}

/** Tareas del ticket y sus acciones, cada una con su recibo; los fallos de apertura y reapertura van al aviso. */
export function useTicketTasks({ ticketId, latestAddedComment, onTasksCountChanged, onActivity }: UseTicketTasksOptions) {
  const receipts = useReceipts();
  const [tasks, setTasks] = useState<TicketTaskResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);
  const [reopeningId, setReopeningId] = useState<number | null>(null);

  // El comentario agregado desde el panel lateral se funde en el render que lo trae, sin pasar por un efecto.
  const [appliedComment, setAppliedComment] = useState(latestAddedComment);
  if (latestAddedComment !== appliedComment) {
    setAppliedComment(latestAddedComment);
    if (latestAddedComment) setTasks((prev) => mergeTaskComment(prev, latestAddedComment));
  }

  const [attempt, setAttempt] = useState(0);
  const reportCount = useEffectEvent((count: number) => onTasksCountChanged?.(count));
  useEffect(() => {
    let active = true;
    ticketsApi
      .getTasks(ticketId)
      .then((data) => {
        if (!active) return;
        setTasks(data);
        setError(null);
        reportCount(data.length);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Error al cargar las tareas.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ticketId, attempt]);

  const replaceTask = (updated: TicketTaskResponse) =>
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));

  async function createTask(formData: FormData) {
    const created = await ticketsApi.createTask(ticketId, formData);
    // Si la relectura falla la tarea ya existe: se agrega a la lista en lugar de avisar de un error que invita a duplicarla.
    const data = (await ticketsApi.getTasks(ticketId).catch(() => null)) ?? [...tasks, created];
    setTasks(data);
    onTasksCountChanged?.(data.length);
    receipts.done({ action: "crear-tarea", title: "Tarea creada", detail: created.title });
    onActivity?.();
  }

  async function completeTask(taskId: number, formData: FormData) {
    const updated = await ticketsApi.completeTask(ticketId, taskId, formData);
    setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
    receipts.done({ action: "completar-tarea", title: "Tarea completada", detail: updated.title });
    onActivity?.();
  }

  function progressSaved(updated: TicketTaskResponse) {
    replaceTask(updated);
    receipts.done({ action: "editar-tarea", title: "Avance registrado", detail: updated.title });
    onActivity?.();
  }

  async function reopenTask(taskId: number) {
    try {
      setReopeningId(taskId);
      const updated = await ticketsApi.reopenTask(ticketId, taskId);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      receipts.done({ action: "reabrir-tarea", title: "Tarea reabierta", detail: updated.title });
      onActivity?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al reabrir la tarea.";
      setToastError(message);
      receipts.failed({ action: "reabrir-tarea", title: "No se pudo reabrir la tarea", detail: message });
    } finally {
      setReopeningId(null);
    }
  }

  async function deleteTask(task: TicketTaskResponse) {
    await ticketsApi.deleteTask(ticketId, task.id);
    const next = tasks.filter((t) => t.id !== task.id);
    setTasks(next);
    onTasksCountChanged?.(next.length);
    receipts.done({ action: "eliminar-tarea", title: "Tarea eliminada", detail: task.title });
    onActivity?.();
  }

  async function openEvidence(taskId: number, attachment: TicketTaskAttachmentResponse) {
    try {
      const link = await ticketsApi.taskAttachmentLink(ticketId, taskId, attachment.id, false);
      if (link.url) window.open(link.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setToastError(err instanceof Error ? err.message : "Error al abrir el archivo.");
    }
  }

  return {
    refresh: () => setAttempt((n) => n + 1),
    tasks,
    loading,
    error,
    toastError,
    dismissToast: () => setToastError(null),
    reopeningId,
    createTask,
    completeTask,
    progressSaved,
    reopenTask,
    deleteTask,
    openEvidence,
  };
}
