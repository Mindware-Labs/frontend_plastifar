import { apiRequest } from "./client";
import type { TicketTopicTaskTemplateResponse } from "../types/api";

export type TaskTemplateAssigneeMode = "TicketAssignee" | "Unassigned" | "SpecificStaff";

export interface SaveTaskTemplateInput {
  title: string;
  description?: string;
  assigneeMode?: TaskTemplateAssigneeMode;
  assignedStaffId?: number | null;
  dueQty?: number | null;
  dueUnit?: string | null;
  sortOrder?: number | null;
  files?: File[];
  removeAttachmentIds?: number[];
}

function buildFormData(input: SaveTaskTemplateInput): FormData {
  const fd = new FormData();
  fd.append("Title", input.title.trim());
  if (input.description?.trim()) fd.append("Description", input.description.trim());
  fd.append("AssigneeMode", input.assigneeMode ?? "TicketAssignee");
  if (input.assigneeMode === "SpecificStaff" && input.assignedStaffId != null && input.assignedStaffId > 0) {
    fd.append("AssignedStaffId", String(input.assignedStaffId));
  }
  if (input.dueQty != null && input.dueQty > 0 && input.dueUnit) {
    fd.append("DueQty", String(input.dueQty));
    fd.append("DueUnit", input.dueUnit);
  }
  if (input.sortOrder != null && input.sortOrder >= 0) {
    fd.append("SortOrder", String(input.sortOrder));
  }
  for (const file of input.files ?? []) {
    fd.append("Files", file);
  }
  for (const id of input.removeAttachmentIds ?? []) {
    fd.append("RemoveAttachmentIds", String(id));
  }
  return fd;
}

export const ticketTopicTaskTemplatesApi = {
  list: (topicId: number) =>
    apiRequest<TicketTopicTaskTemplateResponse[]>(`/api/ticket-topics/${topicId}/task-templates`),

  create: (topicId: number, input: SaveTaskTemplateInput) =>
    apiRequest<TicketTopicTaskTemplateResponse>(`/api/ticket-topics/${topicId}/task-templates`, {
      method: "POST",
      body: buildFormData(input),
    }),

  update: (topicId: number, templateId: number, input: SaveTaskTemplateInput) =>
    apiRequest<TicketTopicTaskTemplateResponse>(
      `/api/ticket-topics/${topicId}/task-templates/${templateId}`,
      { method: "PUT", body: buildFormData(input) },
    ),

  remove: (topicId: number, templateId: number) =>
    apiRequest<void>(`/api/ticket-topics/${topicId}/task-templates/${templateId}`, { method: "DELETE" }),
};
