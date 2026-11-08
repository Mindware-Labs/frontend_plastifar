import { formatDateTime } from "../../../lib/format.ts";
import type { TicketTaskCommentResponse, TicketTaskResponse } from "../../../types/api";

export type TaskFilter = "all" | "pending" | "completed" | "mine";

type TaskLike = Pick<TicketTaskResponse, "id" | "status" | "assignedStaffId">;

export function isPendingTask(task: Pick<TicketTaskResponse, "status">): boolean {
  return task.status !== "Completada" && task.status !== "Cancelada";
}

export function filterTasks<T extends TaskLike>(tasks: readonly T[], filter: TaskFilter, currentStaffId: number): T[] {
  return tasks.filter((t) => {
    if (filter === "pending") return isPendingTask(t);
    if (filter === "completed") return t.status === "Completada";
    if (filter === "mine") return t.assignedStaffId === currentStaffId;
    return true;
  });
}

export function taskFilterCounts(tasks: readonly TaskLike[], currentStaffId: number): Record<TaskFilter, number> {
  return {
    all: tasks.length,
    pending: filterTasks(tasks, "pending", currentStaffId).length,
    completed: filterTasks(tasks, "completed", currentStaffId).length,
    mine: filterTasks(tasks, "mine", currentStaffId).length,
  };
}

/** Con el panel de comentarios de una tarea abierto, solo esa tarea queda a la vista. */
export function visibleTasks<T extends TaskLike>(
  tasks: readonly T[],
  filter: TaskFilter,
  currentStaffId: number,
  activeCommentsTaskId: number | null | undefined,
): T[] {
  const filtered = filterTasks(tasks, filter, currentStaffId);
  return activeCommentsTaskId ? filtered.filter((t) => t.id === activeCommentsTaskId) : filtered;
}

export function isTaskPastDue(task: Pick<TicketTaskResponse, "status" | "dueDate">, now: Date = new Date()): boolean {
  return task.status !== "Completada" && Boolean(task.dueDate) && new Date(task.dueDate!).getTime() < now.getTime();
}

/** Suma el comentario agregado desde el panel lateral a su tarea, sin duplicarlo. */
export function mergeTaskComment<T extends Pick<TicketTaskResponse, "id" | "comments">>(
  tasks: readonly T[],
  added: { taskId: number; comment: TicketTaskCommentResponse },
): T[] {
  return tasks.map((t) =>
    t.id === added.taskId && !t.comments.some((c) => c.id === added.comment.id)
      ? { ...t, comments: [...t.comments, added.comment] }
      : t,
  );
}

/** Solo la fecha, sin la hora. */
export function formatShortDate(iso: string): string {
  return formatDateTime(iso).split(",")[0];
}

export function commentsLabel(count: number): string {
  if (count === 0) return "Comentar";
  return `${count} ${count === 1 ? "comentario" : "comentarios"}`;
}

export function commentsToggleTitle(isActive: boolean, canComment: boolean, count: number): string {
  if (isActive) return "Cerrar panel de comentarios";
  return canComment ? `Ver y escribir comentarios (${count})` : `Ver comentarios (${count})`;
}
