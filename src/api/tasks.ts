import { apiRequest, toQuery } from "./client";
import type {
  BulkActionResult,
  BulkAssignTasksRequest,
  BulkCancelTasksRequest,
  BulkCompleteTasksRequest,
  BulkPriorityTasksRequest,
  BulkStatusTasksRequest,
  SaveTaskTemplate,
  SenderMatch,
  TaskComment,
  TaskDetail,
  TaskListResponse,
  TaskTemplate,
  TaskTemplatePage,
  UpdateTaskRequest,
} from "../types/tasks";
import type { AttachmentLinkResponse } from "../types/api";

export interface TaskQuery {
  page: number;
  pageSize: number;
  search?: string;
  /** activas | realizadas | canceladas */
  view?: string;
  ticketId?: number;
  /** todas | mias | pendientes | enprogreso | completadas | vencidas | porvencer | sinticket */
  chip?: string;
  departmentId?: number;
  priority?: string;
  status?: string;
  sort?: string;
  dir?: "asc" | "desc";
  clientId?: number;
}

export interface TaskTemplateQuery {
  page: number;
  pageSize: number;
  search?: string;
  /** activas | inactivas */
  status?: string;
}

export const taskTemplatesApi = {
  list: (includeInactive = false) =>
    apiRequest<TaskTemplate[]>(`/api/task-templates${toQuery({ includeInactive: includeInactive || undefined })}`),

  listPaged: (query: TaskTemplateQuery) =>
    apiRequest<TaskTemplatePage>(`/api/task-templates/paged${toQuery({ ...query })}`),

  create: (data: SaveTaskTemplate) =>
    apiRequest<TaskTemplate>("/api/task-templates", { method: "POST", body: JSON.stringify(data) }),

  update: (id: number, data: SaveTaskTemplate) =>
    apiRequest<TaskTemplate>(`/api/task-templates/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  remove: (id: number) => apiRequest<void>(`/api/task-templates/${id}`, { method: "DELETE" }),

  addAttachments: (id: number, files: File[]) => {
    const body = new FormData();
    for (const file of files) body.append("Files", file);
    return apiRequest<TaskTemplate>(`/api/task-templates/${id}/attachments`, { method: "POST", body });
  },

  removeAttachment: (id: number, attachmentId: number) =>
    apiRequest<TaskTemplate>(`/api/task-templates/${id}/attachments/${attachmentId}`, { method: "DELETE" }),
};

export const tasksApi = {
  list: (query: TaskQuery) => apiRequest<TaskListResponse>(`/api/tasks${toQuery({ ...query })}`),

  get: (id: number) => apiRequest<TaskDetail>(`/api/tasks/${id}`),

  /** Crea o reutiliza el ticket operativo de los PF-FOR de la tarea (sin vincular a mano). */
  ensureFormTicket: (id: number) =>
    apiRequest<{ ticketId: number; ticketNumber: string }>(`/api/tasks/${id}/form-ticket`, {
      method: "POST",
    }),

  /** Con `null` la tarea queda sin ticket. */
  linkTicket: (id: number, ticketId: number | null) =>
    apiRequest<TaskDetail>(`/api/tasks/${id}/ticket`, { method: "PUT", body: JSON.stringify({ ticketId }) }),

  senderMatch: (email: string) =>
    apiRequest<SenderMatch>(`/api/tasks/sender-match${toQuery({ email })}`),

  create: (form: FormData) =>
    apiRequest<TaskDetail>("/api/tasks", { method: "POST", body: form }),

  update: (id: number, data: UpdateTaskRequest) =>
    apiRequest<TaskDetail>(`/api/tasks/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  comment: (id: number, comment: string, parentId?: number | null) =>
    apiRequest<TaskComment>(`/api/tasks/${id}/comments`, {
      method: "POST",
      body: JSON.stringify({ comment, parentId: parentId ?? null }),
    }),

  addAttachments: (id: number, form: FormData) =>
    apiRequest<TaskDetail>(`/api/tasks/${id}/attachments`, { method: "POST", body: form }),

  complete: (id: number, form: FormData) =>
    apiRequest<TaskDetail>(`/api/tasks/${id}/complete`, { method: "POST", body: form }),

  cancel: (id: number, reason: string) =>
    apiRequest<TaskDetail>(`/api/tasks/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  reopen: (id: number, reason: string) =>
    apiRequest<TaskDetail>(`/api/tasks/${id}/reopen`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  attachmentLink: (id: number, attachmentId: number, download = false) =>
    apiRequest<AttachmentLinkResponse>(
      `/api/tasks/${id}/attachments/${attachmentId}${toQuery({ download: download || undefined })}`,
    ),

  bulkAssign: (data: BulkAssignTasksRequest) =>
    apiRequest<BulkActionResult>("/api/tasks/bulk/assign", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  bulkPriority: (data: BulkPriorityTasksRequest) =>
    apiRequest<BulkActionResult>("/api/tasks/bulk/priority", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  bulkStatus: (data: BulkStatusTasksRequest) =>
    apiRequest<BulkActionResult>("/api/tasks/bulk/status", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  bulkComplete: (data: BulkCompleteTasksRequest) =>
    apiRequest<BulkActionResult>("/api/tasks/bulk/complete", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  bulkCancel: (data: BulkCancelTasksRequest) =>
    apiRequest<BulkActionResult>("/api/tasks/bulk/cancel", {
      method: "POST",
      body: JSON.stringify(data),
    }),
};
