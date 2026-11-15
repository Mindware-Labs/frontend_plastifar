import type { SlaTimeUnit } from "../../../../lib/sla";
import { buildValidationItems, type ValidationItem } from "../../../../lib/validationItems";
import type { SaveTaskTemplateInput } from "../../../../api/ticketTopicTaskTemplates";

export type TaskTemplateAssigneeMode = "TicketAssignee" | "Unassigned" | "SpecificStaff";

export interface TaskTemplateDraft {
  title: string;
  description: string;
  assigneeMode: TaskTemplateAssigneeMode;
  assignedStaffId: string;
  dueQty: string;
  dueUnit: SlaTimeUnit;
  files: File[];
  removeAttachmentIds: number[];
}

export const emptyTaskTemplateDraft = (): TaskTemplateDraft => ({
  title: "",
  description: "",
  assigneeMode: "TicketAssignee",
  assignedStaffId: "",
  dueQty: "",
  dueUnit: "dias",
  files: [],
  removeAttachmentIds: [],
});

export interface PendingTaskTemplate extends TaskTemplateDraft {
  clientKey: string;
}

export function taskTemplateMissingItems(
  draft: TaskTemplateDraft,
  /** Aviso si el responsable elegido no tiene acceso al departamento del motivo; null si no hay conflicto. */
  assigneeConflict: string | null = null,
): ValidationItem[] {
  const dueQty = draft.dueQty.trim();
  const dueValid =
    dueQty === "" || (!Number.isNaN(Number(dueQty)) && Number(dueQty) >= 1 && Number(dueQty) <= 9999);
  const staffValid =
    draft.assigneeMode !== "SpecificStaff" || draft.assignedStaffId.trim().length > 0;

  return buildValidationItems([
    { id: "template-title", label: "Falta el título", short: "el título", valid: draft.title.trim().length > 0 },
    { id: "template-due", label: "El plazo debe ser un entero positivo", short: "un plazo válido", valid: dueValid },
    {
      id: "template-assignee",
      label: "Indica el responsable específico",
      short: "el responsable",
      valid: staffValid,
    },
    {
      id: "template-assignee",
      label: assigneeConflict ?? "",
      short: "un responsable con acceso al departamento",
      valid: assigneeConflict === null,
    },
  ]);
}

export function draftToSaveInput(draft: TaskTemplateDraft, sortOrder: number): SaveTaskTemplateInput {
  return {
    title: draft.title,
    description: draft.description,
    assigneeMode: draft.assigneeMode,
    assignedStaffId:
      draft.assigneeMode === "SpecificStaff" && draft.assignedStaffId
        ? Number(draft.assignedStaffId)
        : null,
    dueQty: draft.dueQty.trim() ? Number(draft.dueQty) : null,
    dueUnit: draft.dueQty.trim() ? draft.dueUnit : null,
    sortOrder,
    files: draft.files,
    removeAttachmentIds: draft.removeAttachmentIds,
  };
}

export function draftFromTemplateResponse(
  item: import("../../../../types/api").TicketTopicTaskTemplateResponse,
): TaskTemplateDraft {
  return {
    title: item.title,
    description: item.description ?? "",
    assigneeMode: (item.assigneeMode as TaskTemplateAssigneeMode) || "TicketAssignee",
    assignedStaffId: item.assignedStaffId ? String(item.assignedStaffId) : "",
    dueQty: item.dueQty != null ? String(item.dueQty) : "",
    dueUnit: (item.dueUnit as SlaTimeUnit) || "dias",
    files: [],
    removeAttachmentIds: [],
  };
}
