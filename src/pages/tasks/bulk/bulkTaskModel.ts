import { buildValidationItems, type ValidationItem } from "../../../lib/validationItems.ts";
import type { TaskPriority } from "../../../types/tasks";

export type BulkModalMode = "asignar" | "prioridad" | "estado" | "completar" | "cancelar";
export type BulkTaskStatus = "Pendiente" | "EnProgreso";

/** Lo que eligió o escribió quien aplica la acción; cada modo usa solo su campo. */
export interface BulkTaskValues {
  /** Vacío: desasignar. */
  staffId: string;
  priority: TaskPriority;
  status: BulkTaskStatus;
  comment: string;
  reason: string;
}

const MIN_REASON_LENGTH = 5;

/** Título, explicación y botón de cada acción; asignar sin colaborador desasigna. */
export function bulkCopy(mode: BulkModalMode, hasStaff: boolean) {
  switch (mode) {
    case "asignar":
      return {
        title: "Asignar tareas en lote",
        description: "Elige un colaborador como responsable o déjalo sin asignar para desvincularlas.",
        submitLabel: hasStaff ? "Asignar colaborador" : "Desasignar colaborador",
        submitVariant: "primary" as const,
      };
    case "prioridad":
      return {
        title: "Cambiar prioridad en lote",
        description: "Establece el nuevo nivel de prioridad e importancia para las tareas seleccionadas.",
        submitLabel: "Aplicar prioridad",
        submitVariant: "primary" as const,
      };
    case "estado":
      return {
        title: "Cambiar estado en lote",
        description: "Actualiza el estado operativo activo de las tareas seleccionadas.",
        submitLabel: "Aplicar estado",
        submitVariant: "primary" as const,
      };
    case "completar":
      return {
        title: "Completar tareas en lote",
        description: "Las tareas seleccionadas pasarán al estado Completada de forma definitiva.",
        submitLabel: "Completar tareas",
        submitVariant: "primary" as const,
      };
    case "cancelar":
      return {
        title: "Cancelar tareas en lote",
        description: "Indica el motivo por el cual se cancelarán estas tareas. Esta acción no se puede revertir.",
        submitLabel: "Cancelar tareas",
        submitVariant: "danger" as const,
      };
  }
}

/** Completar exige comentario y cancelar un motivo de al menos 5 caracteres; el resto no pide nada. */
export function bulkMissingItems(mode: BulkModalMode, comment: string, reason: string): ValidationItem[] {
  if (mode === "completar") {
    return buildValidationItems([
      { id: "bulk-task-comment", label: "Falta el comentario de cierre", short: "el comentario", valid: comment.trim().length > 0 },
    ]);
  }
  if (mode === "cancelar") {
    return buildValidationItems([
      {
        id: "bulk-task-reason",
        label: "Falta el motivo de cancelación (mín. 5 caracteres)",
        short: "el motivo",
        valid: reason.trim().length >= MIN_REASON_LENGTH,
      },
    ]);
  }
  return [];
}

/** Mensaje bajo el campo cuando se intenta aplicar sin lo obligatorio, o null si se puede seguir. */
export function bulkFieldError(mode: BulkModalMode, comment: string, reason: string): string | null {
  if (mode === "completar" && !comment.trim()) return "El comentario de cierre es obligatorio.";
  if (mode === "cancelar" && reason.trim().length < MIN_REASON_LENGTH) {
    return "Ingresa un motivo explicativo de al menos 5 caracteres.";
  }
  return null;
}

/** El motivo deja de estar en falta al llegar al mínimo. */
export function reasonIsLongEnough(reason: string): boolean {
  return reason.trim().length >= MIN_REASON_LENGTH;
}

export function selectionLabel(count: number): string {
  return `${count} ${count === 1 ? "tarea seleccionada" : "tareas seleccionadas"}`;
}

export function impactLabel(count: number): string {
  return count === 1 ? "Se aplicará la acción a 1 tarea seleccionada." : `Se aplicará la acción a ${count} tareas seleccionadas.`;
}

const plural = (count: number, singular: string, many: string) => `${count} ${count === 1 ? singular : many}`;

/** Aviso tras aplicar la acción, con cuántas tareas cambiaron. */
export function bulkReceipt(mode: BulkModalMode, updatedCount: number, values: BulkTaskValues) {
  const updated = plural(updatedCount, "tarea actualizada", "tareas actualizadas");
  switch (mode) {
    case "asignar":
      return {
        action: "bulk-asignar-tareas",
        title: values.staffId ? "Tareas asignadas" : "Tareas desasignadas",
        detail: updated,
      };
    case "prioridad":
      return { action: "bulk-prioridad-tareas", title: "Prioridad actualizada", detail: `${updated} a prioridad ${values.priority}` };
    case "estado":
      return { action: "bulk-estado-tareas", title: "Estado actualizado", detail: `${updated} a estado ${values.status}` };
    case "completar":
      return {
        action: "bulk-completar-tareas",
        title: "Tareas completadas",
        detail: plural(updatedCount, "tarea completada exitosamente", "tareas completadas exitosamente"),
      };
    case "cancelar":
      return {
        action: "bulk-cancelar-tareas",
        title: "Tareas canceladas",
        detail: plural(updatedCount, "tarea cancelada", "tareas canceladas"),
      };
  }
}
