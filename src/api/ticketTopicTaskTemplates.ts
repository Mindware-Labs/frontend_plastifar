import { apiRequest } from "./client";
import type { TicketTopicTaskTemplateResponse } from "../types/api";

export type TaskTemplateAssigneeMode = "TicketAssignee" | "AutoQueue" | "SpecificStaff" | "Unassigned";

export interface SaveTopicTemplateInput {
  taskTemplateId: number;
  assigneeMode: TaskTemplateAssigneeMode;
  assignedStaffId: number | null;
  sortOrder: number | null;
}

export const ticketTopicTaskTemplatesApi = {
  list: (topicId: number) =>
    apiRequest<TicketTopicTaskTemplateResponse[]>(`/api/ticket-topics/${topicId}/task-templates`),

  create: (topicId: number, input: SaveTopicTemplateInput) =>
    apiRequest<TicketTopicTaskTemplateResponse>(`/api/ticket-topics/${topicId}/task-templates`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  update: (topicId: number, linkId: number, input: SaveTopicTemplateInput) =>
    apiRequest<TicketTopicTaskTemplateResponse>(`/api/ticket-topics/${topicId}/task-templates/${linkId}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),

  remove: (topicId: number, linkId: number) =>
    apiRequest<void>(`/api/ticket-topics/${topicId}/task-templates/${linkId}`, { method: "DELETE" }),
};
