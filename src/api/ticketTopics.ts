import { apiRequest, toQuery } from "./client";
import type {
  SaveTicketTopicRequest,
  TicketTopicListResponse,
  TicketTopicResponse,
} from "../types/api";

export interface TicketTopicQuery {
  page: number;
  pageSize: number;
  search?: string;
  /** todos | activos | inactivos */
  status?: string;
  departmentId?: number;
  priority?: string;
  sort?: string;
}

/** Catálogo de motivos: cualquiera lo consulta, solo un administrador lo edita. */
export const ticketTopicsApi = {
  list: (query: TicketTopicQuery) =>
    apiRequest<TicketTopicListResponse>(`/api/ticket-topics${toQuery({ ...query })}`),

  create: (input: SaveTicketTopicRequest) =>
    apiRequest<TicketTopicResponse>("/api/ticket-topics", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  update: (id: number, input: SaveTicketTopicRequest) =>
    apiRequest<TicketTopicResponse>(`/api/ticket-topics/${id}`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),

  setActive: (id: number, isActive: boolean) =>
    apiRequest<TicketTopicResponse>(`/api/ticket-topics/${id}/active`, {
      method: "POST",
      body: JSON.stringify({ isActive }),
    }),

  remove: (id: number) => apiRequest<void>(`/api/ticket-topics/${id}`, { method: "DELETE" }),

  bulk: (input: { ids: number[]; action: "activate" | "deactivate" | "delete" }) =>
    apiRequest<{ updatedCount: number; totalRequested: number }>("/api/ticket-topics/bulk", {
      method: "POST",
      body: JSON.stringify({ ids: input.ids, action: input.action }),
    }),
};
