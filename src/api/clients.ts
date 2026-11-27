import { apiRequest, toQuery } from "./client";
import type {
  BulkReassignSalesRepRequest,
  BulkReassignSalesRepResponse,
  Client,
  ClientDetailResponse,
  ClientListResponse,
  ClientMergeCounts,
  Contact,
  DuplicateListResponse,
  SimilarClient,
  SaveClientRequest,
  SaveContactRequest,
} from "../types/clients";

export interface ClientQuery {
  page: number;
  pageSize: number;
  search?: string;
  salesRepId?: number;
  type?: string;
  /** todos | activos | inactivos | sinvendedor */
  status?: string;
  /** todos | sintickets | contickets | abiertos */
  focus?: string;
  sort?: string;
  dir?: "asc" | "desc";
}

export interface ContactQuery {
  page: number;
  pageSize: number;
  search?: string;
  /** todos | activos | inactivos */
  status?: string;
  sort?: string;
}

export interface ContactCounts {
  all: number;
  active: number;
  inactive: number;
}

/** ContactsController.List pagina en servidor desde la seccion 4.1 del plan. */
export interface ContactListResponse {
  items: Contact[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  counts: ContactCounts;
}

export const clientsApi = {
  list: (query: ClientQuery) => apiRequest<ClientListResponse>(`/api/clients${toQuery({ ...query })}`),

  get: (id: number) => apiRequest<ClientDetailResponse>(`/api/clients/${id}`),

  create: (data: SaveClientRequest) =>
    apiRequest<Client>("/api/clients", { method: "POST", body: JSON.stringify(data) }),

  update: (id: number, data: SaveClientRequest) =>
    apiRequest<Client>(`/api/clients/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  deactivate: (id: number) => apiRequest<void>(`/api/clients/${id}/deactivate`, { method: "POST" }),

  activate: (id: number) => apiRequest<void>(`/api/clients/${id}/activate`, { method: "POST" }),

  remove: (id: number) => apiRequest<void>(`/api/clients/${id}`, { method: "DELETE" }),

  duplicates: () => apiRequest<DuplicateListResponse>("/api/clients/duplicates"),

  /** Fichas que se parecen a lo que se está escribiendo; `excludeId` es la propia al editar. */
  similar: (query: { name?: string; taxId?: string; email?: string; phone?: string; excludeId?: number }) =>
    apiRequest<SimilarClient[]>(`/api/clients/similar${toQuery({ ...query })}`),

  /** Fusiona `sourceClientId` en `targetId`: el primero queda dado de baja. */
  merge: (targetId: number, sourceClientId: number) =>
    apiRequest<ClientMergeCounts>(`/api/clients/${targetId}/merge`, {
      method: "POST",
      body: JSON.stringify({ sourceClientId }),
    }),

  bulkReassignSalesRep: (data: BulkReassignSalesRepRequest) =>
    apiRequest<BulkReassignSalesRepResponse>("/api/clients/bulk/sales-rep", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  contacts: {
    // Sin `pageSize` por defecto: el tamano lo decide la pestana, y el tope de
    // 1..100 lo impone el servidor (seccion 4.1). Pedir 100 de oficio era traer
    // la tabla entera con otro nombre.
    list: (clientId: number, query: ContactQuery) =>
      apiRequest<ContactListResponse>(`/api/clients/${clientId}/contacts${toQuery({ ...query })}`),

    create: (clientId: number, data: SaveContactRequest) =>
      apiRequest<Contact>(`/api/clients/${clientId}/contacts`, {
        method: "POST",
        body: JSON.stringify(data),
      }),

    update: (id: number, data: SaveContactRequest) =>
      apiRequest<Contact>(`/api/contacts/${id}`, { method: "PUT", body: JSON.stringify(data) }),

    makePrimary: (id: number) => apiRequest<void>(`/api/contacts/${id}/make-primary`, { method: "POST" }),

    remove: (id: number) => apiRequest<void>(`/api/contacts/${id}`, { method: "DELETE" }),
  },
};
