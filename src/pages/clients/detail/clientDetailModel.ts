import type { ContactCounts } from "../../../api/clients";
import { formatTicketCode } from "../../../lib/format.ts";
import type { EnterpriseListReturnRecord } from "../../../lib/enterpriseListReturn";
import type { TicketListItemResponse } from "../../../types/api";
import type { Contact, SaveContactRequest } from "../../../types/clients";

export type ClientDetailSection = "datos" | "actividad" | "contactos" | "historial";

export type ContactChipKey = "todos" | "activos" | "inactivos";

export const CONTACT_CHIPS: { key: ContactChipKey; label: string; countKey: keyof ContactCounts }[] = [
  { key: "todos", label: "Todos", countKey: "all" },
  { key: "activos", label: "Activos", countKey: "active" },
  { key: "inactivos", label: "Inactivos", countKey: "inactive" },
];

/** Filtro `status` de la API de contactos; «todos» no filtra. */
export function contactStatusFilter(chip: ContactChipKey): string | undefined {
  return chip === "todos" ? undefined : chip;
}

export type TicketChipKey = "todos" | "abiertos" | "cerrados";

export function isTicketChipKey(value: unknown): value is TicketChipKey {
  return value === "todos" || value === "abiertos" || value === "cerrados";
}

/** Filtro `status` de la API de tickets; «todos» no filtra. */
export function ticketStatusFilter(chip: TicketChipKey): string | undefined {
  return chip === "todos" ? undefined : chip;
}

export interface CountChipItem<K extends string> {
  key: K;
  label: string;
  count: number;
}

/** Los cerrados se calculan como total menos abiertos. */
export function ticketChipItems(totalTickets: number | null, openTickets: number | undefined): CountChipItem<TicketChipKey>[] {
  return [
    { key: "todos", label: "Todos", count: totalTickets ?? 0 },
    { key: "abiertos", label: "Abiertos", count: openTickets ?? 0 },
    { key: "cerrados", label: "Cerrados", count: (totalTickets ?? 0) - (openTickets ?? 0) },
  ];
}

export function clientDetailSections(id: string | undefined, totalContacts: number, totalTickets: number | null) {
  return [
    { label: "Datos", to: `/clientes/${id}` },
    { label: "Actividad", to: `/clientes/${id}/actividad` },
    { label: `Contactos (${totalContacts})`, to: `/clientes/${id}/contactos` },
    {
      label: totalTickets === null ? "Historial de tickets" : `Historial de tickets (${totalTickets})`,
      to: `/clientes/${id}/historial`,
    },
  ];
}

/** El principal de la página visible y, si no está ahí, el de la vista previa de la ficha. */
export function findPrimaryContact(rows: readonly Contact[], preview: readonly Contact[]): Contact | null {
  return rows.find((c) => c.isPrimary) ?? preview.find((c) => c.isPrimary) ?? null;
}

export function contactFullName(contact: Pick<Contact, "firstName" | "lastName">): string {
  return `${contact.firstName} ${contact.lastName}`;
}

/** El principal activo no se desactiva: antes hay que marcar otro como principal. */
export function isContactToggleLocked(contact: Pick<Contact, "isPrimary" | "isActive">): boolean {
  return contact.isPrimary && contact.isActive;
}

export function contactToggleLabel(contact: Pick<Contact, "firstName" | "isPrimary" | "isActive">): string {
  if (isContactToggleLocked(contact)) {
    return "El contacto principal no se desactiva: marca otro como principal primero";
  }
  return contact.isActive ? `Desactivar a ${contact.firstName}` : `Reactivar a ${contact.firstName}`;
}

/** Mismos datos del contacto con el estado invertido. */
export function toggleContactRequest(contact: Contact): SaveContactRequest {
  return {
    firstName: contact.firstName,
    lastName: contact.lastName,
    email: contact.email,
    phone: contact.phone,
    position: contact.position,
    isPrimary: contact.isPrimary,
    isActive: !contact.isActive,
  };
}

export function ticketDisplayCode(ticket: Pick<TicketListItemResponse, "id" | "number">): string {
  return ticket.number || formatTicketCode(ticket.id);
}

interface HistoryReturnOptions {
  clientId: number;
  clientName: string | undefined;
  ticket: Pick<TicketListItemResponse, "id" | "number" | "subject"> | undefined;
  scrollY: number;
  listState: Record<string, unknown>;
}

/** Lo que se guarda para volver al historial del cliente desde la ficha completa del ticket. */
export function clientHistoryReturnSnapshot({
  clientId,
  clientName,
  ticket,
  scrollY,
  listState,
}: HistoryReturnOptions): Omit<EnterpriseListReturnRecord, "ticketId"> {
  return {
    listPath: `/clientes/${clientId}/historial`,
    scrollY,
    bannerTitle: `Historial de ${clientName ?? "cliente"}`,
    bannerDetail: ticket ? `${ticketDisplayCode(ticket)} · ${ticket.subject}` : undefined,
    listState,
  };
}
