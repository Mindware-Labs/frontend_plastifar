import { apiBlob, apiRequest, toQuery } from "./client";
import type {
  AttachmentLinkResponse,
  ContactResponse,
  EmailNoteResponse,
  StaffOptionResponse,
  EmailBulkAction,
  EmailBulkResponse,
  EmailBodyResponse,
  EmailDetailResponse,
  EmailFolderCounts,
  EmailListResponse,
  EmailThreadMessageResponse,
  EmptyTrashResponse,
} from "../types/api";
import type { EmailLinkedTask } from "../types/tasks";

export interface EmailQuery {
  page: number;
  pageSize: number;
  /** inbox | archived | starred | trash | sent */
  folder?: string;
  /** todos | sin-ticket | con-ticket | sin-responder */
  filter?: string;
  search?: string;
  /** Direccion exacta, como remitente o destinatario de cualquier correo del hilo. */
  from?: string;
  /** ISO con zona; until es exclusivo (la medianoche siguiente al ultimo dia). */
  since?: string;
  until?: string;
  hasAttachments?: string;
}

/** Lo que comparten respuesta, correo nuevo y reenvio. */
export interface OutboundInput {
  body: string;
  bodyHtml?: string;
  cc?: string;
  bcc?: string;
  files?: File[];
  clientToken?: string;
  /** Tipos de datos sensibles que la persona aceptó enviar («card,password»); queda en la bitácora. */
  sensitiveConfirmed?: string;
}

function buildForm(input: OutboundInput) {
  const form = new FormData();
  form.append("body", input.body);
  if (input.clientToken) form.append("clientToken", input.clientToken);
  if (input.sensitiveConfirmed) form.append("sensitiveConfirmed", input.sensitiveConfirmed);
  if (input.bodyHtml) form.append("bodyHtml", input.bodyHtml);
  if (input.cc) form.append("cc", input.cc);
  if (input.bcc) form.append("bcc", input.bcc);
  for (const file of input.files ?? []) form.append("attachments", file);
  return form;
}

export const emailsApi = {
  list: (query: EmailQuery) => apiRequest<EmailListResponse>(`/api/emails${toQuery({ ...query })}`),

  counts: () => apiRequest<EmailFolderCounts>("/api/emails/counts"),

  bulk: (ids: number[], action: EmailBulkAction) =>
    apiRequest<EmailBulkResponse>("/api/emails/bulk", {
      method: "POST",
      body: JSON.stringify({ ids, action }),
    }),

  // Solo desde la papelera; un 409 significa que la conversacion tiene ticket y se conserva.
  remove: (id: number) => apiRequest<void>(`/api/emails/${id}`, { method: "DELETE" }),

  emptyTrash: () => apiRequest<EmptyTrashResponse>("/api/emails/trash/empty", { method: "POST" }),

  markRead: (id: number) => apiRequest<void>(`/api/emails/${id}/read`, { method: "POST" }),

  // Limpia el "recien asignada" de quien la abre; a nadie mas le toca verla desaparecer.
  markAssignmentSeen: (id: number) => apiRequest<void>(`/api/emails/${id}/assign/seen`, { method: "POST" }),

  get: (id: number) => apiRequest<EmailDetailResponse>(`/api/emails/${id}`),

  /** Cuerpo completo de un correo del hilo: el detalle solo trae un extracto de cada uno. */
  body: (id: number) => apiRequest<EmailBodyResponse>(`/api/emails/${id}/body`),

  linkedTasks: (id: number) => apiRequest<EmailLinkedTask[]>(`/api/emails/${id}/tasks`),

  // download fuerza la descarga: sin el, los tipos que el navegador sabe mostrar se abren.
  attachmentLink: (emailId: number, attachmentId: number, download = false) =>
    apiRequest<AttachmentLinkResponse>(
      `/api/emails/${emailId}/attachments/${attachmentId}${toQuery({ download: download ? "true" : undefined })}`,
    ),

  reply: (id: number, input: OutboundInput) =>
    apiRequest<EmailThreadMessageResponse>(`/api/emails/${id}/reply`, {
      method: "POST",
      body: buildForm(input),
    }),

  compose: (input: OutboundInput & { to: string; subject: string }) => {
    const form = buildForm(input);
    form.append("to", input.to);
    form.append("subject", input.subject);

    return apiRequest<EmailThreadMessageResponse>("/api/emails/compose", {
      method: "POST",
      body: form,
    });
  },

  // El comentario puede ir vacio; el original viaja debajo, con sus adjuntos salvo que se pida lo contrario.
  forward: (id: number, input: OutboundInput & { to: string; includeAttachments: boolean }) => {
    const form = buildForm(input);
    form.append("to", input.to);
    form.append("includeAttachments", input.includeAttachments ? "true" : "false");

    return apiRequest<EmailThreadMessageResponse>(`/api/emails/${id}/forward`, {
      method: "POST",
      body: form,
    });
  },

  // Vuelve a poner en la cola de salida un correo que agoto sus reintentos.
  retry: (id: number) =>
    apiRequest<EmailThreadMessageResponse>(`/api/emails/${id}/retry`, { method: "POST" }),

  // ---- Conversacion: quien la atiende, notas, exportar ----

  assign: (id: number, staffId: number | null) =>
    apiRequest<{ assignedStaffId: number | null; assignedStaffName: string | null }>(`/api/emails/${id}/assign`, {
      method: "POST",
      body: JSON.stringify({ staffId }),
    }),

  notes: (id: number) => apiRequest<EmailNoteResponse[]>(`/api/emails/${id}/notes`),

  addNote: (id: number, body: string, parentId?: number | null) =>
    apiRequest<EmailNoteResponse>(`/api/emails/${id}/notes`, {
      method: "POST",
      body: JSON.stringify({ body, parentId: parentId ?? null }),
    }),

  contacts: (q: string) => apiRequest<ContactResponse[]>(`/api/emails/contacts${toQuery({ q })}`),

  contactDirectory: () => apiRequest<ContactResponse[]>("/api/emails/contact-directory"),

  // El archivo llega con la sesion: se baja como blob y se entrega al navegador.
  exportConversation: (id: number, includeNotes: boolean = true) =>
    apiBlob(`/api/emails/${id}/export?includeNotes=${includeNotes}`),

  staffOptions: () => apiRequest<StaffOptionResponse[]>("/api/staff/options"),

  archive: (id: number) => apiRequest<void>(`/api/emails/${id}/archive`, { method: "POST" }),

  toggleStar: (id: number, starred?: boolean) =>
    apiRequest<{ starred: boolean }>(`/api/emails/${id}/star`, {
      method: "POST",
      body: JSON.stringify({ starred }),
    }),

  trash: (id: number) => apiRequest<void>(`/api/emails/${id}/trash`, { method: "POST" }),

  restore: (id: number) => apiRequest<void>(`/api/emails/${id}/restore`, { method: "POST" }),
};
