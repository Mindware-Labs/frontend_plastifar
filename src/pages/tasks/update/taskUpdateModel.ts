import { buildValidationItems, type ValidationItem } from "../../../lib/validationItems.ts";

export type TaskUpdateMode = "progress" | "complete";

/** Quien puede comentar empieza registrando avance; si solo puede completar, va directo al cierre. */
export function defaultUpdateMode(canComment: boolean): TaskUpdateMode {
  return canComment ? "progress" : "complete";
}

/** El avance deja la tarea abierta: si no estaba pendiente ni en progreso, se propone «En progreso». */
export function openStatusOf(status: string): "Pendiente" | "EnProgreso" {
  return status === "Pendiente" || status === "EnProgreso" ? status : "EnProgreso";
}

export function updateModeDescription(mode: TaskUpdateMode): string {
  return mode === "progress"
    ? "Deja constancia de consultas, mensajes o gestiones intermedias. La tarea sigue abierta hasta que la completes."
    : "El cierre queda sellado con tu usuario y la hora. Después solo se puede reabrir de forma explícita.";
}

export function progressMissingItems(note: string): ValidationItem[] {
  return buildValidationItems([
    {
      id: "task-update-note",
      label: "Falta describir el avance o la gestión",
      short: "el registro del avance",
      valid: note.trim().length > 0,
    },
  ]);
}

export function completeMissingItems(comment: string): ValidationItem[] {
  return buildValidationItems([
    { id: "task-complete-comment", label: "Falta el comentario de cierre", short: "el comentario", valid: comment.trim().length > 0 },
  ]);
}

/** Adjuntos de un avance, todos bajo «Files». */
export function attachmentsFormData(files: File[]): FormData {
  const form = new FormData();
  for (const file of files) form.append("Files", file);
  return form;
}

/** Cierre de la tarea: el comentario sin espacios sobrantes y las evidencias. */
export function completionFormData(comment: string, files: File[]): FormData {
  const form = new FormData();
  form.set("Comment", comment.trim());
  for (const file of files) form.append("Files", file);
  return form;
}
