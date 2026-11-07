import { buildValidationItems, type ValidationItem } from "../../../../lib/validationItems.ts";
import type { UpdateCategory } from "./ticketTransitions";

export type UpdateStep = 1 | 2 | 3;

export const STEP1_FIELD_ID = "update-status-radiogroup";
export const VERDICT_FIELD_ID = "update-verdict";
export const COMMENT_FIELD_ID = "update-comment";

export interface UpdateStatusCopy {
  eyebrowStep: string | undefined;
  title: string;
  description: string | undefined;
}

/** Textos de cabecera del dialogo segun categoria, paso y si ya se guardo. */
export function getUpdateStatusCopy(
  category: UpdateCategory | undefined,
  step: UpdateStep,
  success: boolean,
): UpdateStatusCopy {
  if (success) return { eyebrowStep: undefined, title: "¡Operación exitosa!", description: undefined };
  const eyebrowStep = `Paso ${step} de ${category === "veredicto" ? 3 : 2}`;
  if (step === 1) return { eyebrowStep, title: "Actualizar ticket", description: "Elige qué hacer con este ticket." };
  if (category === "veredicto") {
    return step === 2
      ? {
          eyebrowStep,
          title: "Completar ticket",
          description: "Selecciona el veredicto y confirma si deseas notificar al cliente.",
        }
      : {
          eyebrowStep,
          title: "Resolución y evidencias",
          description: "Redacta el comentario de cierre y adjunta archivos de soporte.",
        };
  }
  if (category === "cancelar") {
    return { eyebrowStep, title: "Cancelar ticket", description: "Indica el motivo por el cual se cancela el ticket." };
  }
  if (category === "pausar") {
    return {
      eyebrowStep,
      title: "Pausar ticket",
      description: "Especifica el motivo de la pausa en la atención del ticket.",
    };
  }
  return { eyebrowStep, title: "Confirmar acción", description: "Completa los datos para confirmar la actualización." };
}

export function getStep1Missing(targetStatus: string, openTasksCount: number): ValidationItem[] {
  return buildValidationItems([
    {
      id: STEP1_FIELD_ID,
      label: "Falta elegir la nueva situación del ticket",
      short: "una opción",
      valid: targetStatus.length > 0,
    },
    {
      id: STEP1_FIELD_ID,
      label: `Hay ${openTasksCount} ${openTasksCount === 1 ? "tarea abierta" : "tareas abiertas"}: complétalas o elimínalas antes de cerrar el ticket`,
      short: "cerrar las tareas",
      valid: openTasksCount === 0 || (targetStatus !== "Solucionado" && targetStatus !== "Cancelado"),
    },
  ]);
}

export function getVerdictMissing(verdictId: string): ValidationItem[] {
  return buildValidationItems([
    { id: VERDICT_FIELD_ID, label: "Falta elegir el veredicto", short: "el veredicto", valid: verdictId.length > 0 },
  ]);
}

export function getClosingCommentMissing(comment: string): ValidationItem[] {
  return buildValidationItems([
    {
      id: COMMENT_FIELD_ID,
      label: "Falta el comentario de cierre",
      short: "el comentario de cierre",
      valid: comment.trim().length > 0,
    },
  ]);
}

export function getReasonMissing(category: UpdateCategory | undefined, comment: string): ValidationItem[] {
  if (category !== "cancelar" && category !== "pausar" && category !== "otro") return [];
  return buildValidationItems([
    {
      id: COMMENT_FIELD_ID,
      label:
        category === "cancelar"
          ? "Falta el motivo de cancelación"
          : category === "pausar"
            ? "Falta el motivo de la pausa"
            : "Falta el comentario de reapertura",
      short: category === "otro" ? "el comentario" : "el motivo",
      valid: comment.trim().length > 0,
    },
  ]);
}

/** Error que bloquea la confirmacion final, o null si se puede enviar. */
export function getConfirmError(category: UpdateCategory | undefined, verdictId: string, comment: string): string | null {
  const hasComment = comment.trim().length > 0;
  if (category === "cancelar" && !hasComment) return "Motivo de cancelación requerido";
  if (category === "pausar" && !hasComment) return "Motivo de pausa requerido";
  if (category === "otro" && !hasComment) return "Comentario de reapertura requerido";
  if (category === "veredicto") {
    if (!verdictId) return "Selecciona un veredicto";
    if (!hasComment) return "Comentario de cierre requerido";
  }
  return null;
}

export interface StatusUpdateInput {
  targetStatus: string;
  category: UpdateCategory | undefined;
  verdictId: string;
  comment: string;
  notifyClient: boolean;
  attachments: readonly File[];
}

export function buildStatusUpdateFormData(input: StatusUpdateInput): FormData {
  const formData = new FormData();
  formData.append("Status", input.targetStatus);
  const reason = input.comment.trim();
  if (reason) formData.append("Reason", reason);
  if (input.category === "veredicto" && input.verdictId) formData.append("VerdictId", input.verdictId);
  if (input.category === "cancelar" || input.category === "veredicto") {
    formData.append("NotifyClient", input.notifyClient ? "true" : "false");
  }
  if (input.category === "veredicto") input.attachments.forEach((file) => formData.append("Attachments", file));
  return formData;
}

export function reasonFieldCopy(category: UpdateCategory | undefined): { label: string; placeholder: string } {
  if (category === "cancelar") {
    return {
      label: "Motivo de cancelación",
      placeholder: "Explica la razón de anulación (creado por error, duplicado, prueba)…",
    };
  }
  if (category === "pausar") {
    return { label: "Motivo de la pausa", placeholder: "Explica por qué se pausa este ticket…" };
  }
  return { label: "Comentario de reapertura", placeholder: "Explica por qué se reabre o reanuda este ticket…" };
}
