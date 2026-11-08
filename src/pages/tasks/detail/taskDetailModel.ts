import type { InternalNoteThreadItem } from "../../../components/notes/InternalNoteThread";
import type { PermissionKey } from "../../../lib/permissions";
import type { TaskComment, TaskDetail, TaskStatus } from "../../../types/tasks";
import type { TaskDetailTab, TaskTimelineItem } from "../TaskTimelineSheet";

const DETAIL_TABS: readonly TaskDetailTab[] = ["datos", "notas", "formularios", "reclamacion"];

/** Acciones de la ficha que abren un diálogo sobre la tarea. */
export type TaskAction = "edit" | "update" | "cancel" | "reopen";

export function isTaskDetailTab(value: string | null): value is TaskDetailTab {
  return value !== null && (DETAIL_TABS as readonly string[]).includes(value);
}

/** «Formularios» y «Reclamación» comparten pestaña y ocupan el ancho completo. */
export function isTaskFormsTab(tab: TaskDetailTab): boolean {
  return tab === "formularios" || tab === "reclamacion";
}

export function isTaskClosed(status: TaskStatus): boolean {
  return status === "Completada" || status === "Cancelada";
}

export function canUpdateTask(task: Pick<TaskDetail, "status" | "canComplete" | "canComment">): boolean {
  return !isTaskClosed(task.status) && (task.canComplete || task.canComment);
}

/** Basta con poder leer uno de los formularios PF-FOR; reclamaciones se acotan al departamento de la tarea. */
export function canReadTaskForms(
  can: (permission: PermissionKey, departmentId?: number) => boolean,
  departmentId: number,
): boolean {
  return can("claims.read", departmentId) || can("withdrawals.read") || can("discrepancies.read") || can("quality.read");
}

const byDate = (a: { createdAt: string }, b: { createdAt: string }) =>
  new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();

/** Eventos y notas por fecha; el evento «Comentario» se omite porque la nota ya aparece. */
export function buildTaskTimeline(task: Pick<TaskDetail, "events" | "comments">): TaskTimelineItem[] {
  return [
    ...task.events
      .filter((e) => e.eventType !== "Comentario")
      .map((e): TaskTimelineItem => ({ kind: "event", data: e, createdAt: e.createdAt })),
    ...task.comments.map((c): TaskTimelineItem => ({ kind: "comment", data: c, createdAt: c.createdAt })),
  ].sort(byDate);
}

export function taskStatusDotClass(status: TaskStatus): string {
  if (status === "Completada") return "bg-emerald-500";
  if (status === "Cancelada") return "bg-zinc-400";
  return status === "EnProgreso" ? "bg-amber-500" : "bg-blue-500";
}

/** Fecha límite legible; las de medianoche o fin de día se muestran sin hora. */
export function formatTaskDue(value: string | null): string {
  if (!value) return "Sin fecha límite";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "Sin fecha límite";
  const hasTime = !value.includes("T00:00:00") && !value.includes("T23:59:59");
  return hasTime
    ? date.toLocaleString("es-DO", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
    : date.toLocaleDateString("es-DO", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

export function toTaskNoteThreadItems(comments: readonly TaskComment[]): InternalNoteThreadItem[] {
  return comments.map((comment) => ({
    id: comment.id,
    parentId: comment.parentId ?? null,
    authorStaffId: comment.authorStaffId,
    authorName: comment.authorName,
    body: comment.comment,
    createdAt: comment.createdAt,
  }));
}

export interface TaskNotesEmptyCopy {
  title: string;
  body: string;
}

export function taskNotesEmptyCopy(status: TaskStatus): TaskNotesEmptyCopy {
  if (status === "Completada") {
    return {
      title: "Sin notas registradas",
      body: "Esta tarea se completó sin registrar notas de seguimiento durante su ciclo de vida.",
    };
  }
  if (status === "Cancelada") {
    return {
      title: "Sin notas registradas",
      body: "Esta tarea fue cancelada sin registrar notas de seguimiento durante su ciclo de vida.",
    };
  }
  return {
    title: "Nada anotado todavía",
    body: "Aquí queda lo que el equipo necesita saber sobre el avance de la tarea: cómo fue la llamada, qué se intentó ya, con quién quedó pendiente.",
  };
}
