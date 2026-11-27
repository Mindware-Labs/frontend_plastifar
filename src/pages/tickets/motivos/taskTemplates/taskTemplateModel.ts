import { buildValidationItems, type ValidationItem } from "../../../../lib/validationItems";
import type { SaveTopicTemplateInput, TaskTemplateAssigneeMode } from "../../../../api/ticketTopicTaskTemplates";
import type { TicketTopicTaskTemplateResponse } from "../../../../types/api";

export type { TaskTemplateAssigneeMode };

export const ASSIGNEE_OPTIONS: { value: TaskTemplateAssigneeMode; label: string }[] = [
  { value: "TicketAssignee", label: "Responsable del ticket" },
  { value: "AutoQueue", label: "Cola automática del departamento" },
  { value: "SpecificStaff", label: "Persona específica" },
  { value: "Unassigned", label: "Sin asignar" },
];

export interface TaskTemplateDraft {
  taskTemplateId: string;
  /** Solo para mostrar el enlace antes de guardarlo. */
  title: string;
  assigneeMode: TaskTemplateAssigneeMode;
  assignedStaffId: string;
}

export const emptyTaskTemplateDraft = (): TaskTemplateDraft => ({
  taskTemplateId: "",
  title: "",
  assigneeMode: "TicketAssignee",
  assignedStaffId: "",
});

export interface PendingTaskTemplate extends TaskTemplateDraft {
  clientKey: string;
}

export function taskTemplateMissingItems(draft: TaskTemplateDraft): ValidationItem[] {
  return buildValidationItems([
    { id: "link-template", label: "Elige una plantilla", short: "la plantilla", valid: draft.taskTemplateId !== "" },
    {
      id: "link-assignee",
      label: "Indica el responsable específico",
      short: "el responsable",
      valid: draft.assigneeMode !== "SpecificStaff" || draft.assignedStaffId !== "",
    },
  ]);
}

export function draftToSaveInput(draft: TaskTemplateDraft, sortOrder: number): SaveTopicTemplateInput {
  return {
    taskTemplateId: Number(draft.taskTemplateId),
    assigneeMode: draft.assigneeMode,
    assignedStaffId:
      draft.assigneeMode === "SpecificStaff" && draft.assignedStaffId ? Number(draft.assignedStaffId) : null,
    sortOrder,
  };
}

export function draftFromTemplateResponse(item: TicketTopicTaskTemplateResponse): TaskTemplateDraft {
  return {
    taskTemplateId: String(item.taskTemplateId),
    title: item.title,
    assigneeMode: (item.assigneeMode as TaskTemplateAssigneeMode) || "TicketAssignee",
    assignedStaffId: item.assignedStaffId ? String(item.assignedStaffId) : "",
  };
}

export function assigneeLabel(mode: string, staffName?: string | null): string {
  if (mode === "SpecificStaff" && staffName) return staffName;
  return ASSIGNEE_OPTIONS.find((option) => option.value === mode)?.label ?? "Sin asignar";
}
