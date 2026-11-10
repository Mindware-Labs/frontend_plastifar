import { z } from "zod";
import { buildValidationItems, type ValidationItem } from "../../../lib/validationItems.ts";
import { staffBelongsToDepartment } from "../../../lib/departments.ts";
import type { SlaPolicy } from "../../../types/settings";
import type { CreateManualTicketRequest, TicketContactOption, TicketStaffOptionResponse, TicketTopicOption } from "../../../types/api";
import type { Contact } from "../../../types/clients";

export const createTicketSchema = z.object({
  clientId: z.string().optional(),
  contactId: z.string().optional(),
  topicId: z.string().optional(),
  subject: z
    .string()
    .trim()
    .min(3, "El asunto debe tener al menos 3 caracteres")
    .max(200, "El asunto no puede superar los 200 caracteres"),
  slaPolicyId: z.string().trim().min(1, "Elige una política SLA"),
  departmentId: z.string().optional(),
  assignedStaffId: z.string().optional(),
  initialMessage: z.string().optional(),
});

export type CreateTicketValues = z.infer<typeof createTicketSchema>;

/** Id del contenedor de la política SLA: no es un campo enfocable, se lleva a la vista. */
export const CREATE_TICKET_SLA_ID = "create-ticket-sla";

export function createTicketDefaults(input: {
  initialSubject?: string;
  initialAssignedStaffId?: number | null;
  initialMessage: string;
}): CreateTicketValues {
  return {
    clientId: "",
    contactId: "",
    topicId: "",
    subject: input.initialSubject ?? "",
    slaPolicyId: "",
    departmentId: "",
    assignedStaffId: input.initialAssignedStaffId ? String(input.initialAssignedStaffId) : "",
    initialMessage: input.initialMessage,
  };
}

/** Normaliza saltos de línea suaves en correos pegados para aprovechar el ancho. */
export function reflowPlainText(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((paragraph) =>
      paragraph
        .split("\n")
        .map((line) => line.trim())
        .join(" ")
        .trim(),
    )
    .join("\n\n");
}

const idOrNull = (value: string | undefined) => (value ? Number(value) : null);

export function buildCreateTicketRequest(
  values: CreateTicketValues,
  extras: { productIds: number[]; emailId?: number },
): CreateManualTicketRequest {
  return {
    clientId: idOrNull(values.clientId),
    contactId: idOrNull(values.contactId),
    topicId: idOrNull(values.topicId),
    productIds: extras.productIds.length > 0 ? extras.productIds : null,
    subject: values.subject.trim(),
    slaPolicyId: Number(values.slaPolicyId),
    departmentId: idOrNull(values.departmentId),
    assignedStaffId: idOrNull(values.assignedStaffId),
    initialMessage: values.initialMessage?.trim() || null,
    emailId: extras.emailId ?? null,
  };
}

/** Aviso si el colaborador elegido no pertenece al departamento elegido; null si la combinación vale. */
export function assignmentConflict(
  staff: readonly TicketStaffOptionResponse[],
  departments: readonly { id: number; name: string }[],
  departmentId: string | undefined,
  staffId: string | undefined,
): string | null {
  if (!departmentId || !staffId) return null;
  const person = staff.find((s) => String(s.id) === staffId);
  if (!person || staffBelongsToDepartment(person, Number(departmentId))) return null;
  const department = departments.find((d) => String(d.id) === departmentId)?.name ?? "el departamento elegido";
  return `${person.fullName} no pertenece a ${department}. Elige a otra persona o cambia el departamento.`;
}

export function createTicketMissing(subject: string, slaPolicyId: string, assignmentProblem: string | null = null): ValidationItem[] {
  return buildValidationItems([
    {
      id: "ticket-subject",
      label: "Falta el asunto (mínimo 3 caracteres)",
      short: "el asunto",
      valid: subject.trim().length >= 3,
    },
    {
      id: CREATE_TICKET_SLA_ID,
      label: "Falta elegir la política SLA",
      short: "la política SLA",
      valid: slaPolicyId.trim().length > 0,
    },
    {
      id: "ticket-assigned-staff",
      label: assignmentProblem ?? "",
      short: "el colaborador",
      valid: assignmentProblem === null,
    },
  ]);
}

export function toContactOption(contact: Contact): TicketContactOption {
  return {
    id: contact.id,
    fullName: `${contact.firstName} ${contact.lastName}`.trim(),
    email: contact.email,
    phone: contact.phone,
    position: contact.position,
    isPrimary: contact.isPrimary,
  };
}

export function contactOptionLabel(contact: TicketContactOption): string {
  return `${contact.fullName}${contact.isPrimary ? " (Principal)" : ""}${contact.email ? ` · ${contact.email}` : ""}`;
}

/** Si el contacto elegido no es del cliente, el principal o el primero; null si sigue valiendo. */
export function contactToSelect(options: readonly TicketContactOption[], currentContactId: string | undefined): string | null {
  if (options.length === 0 || options.some((k) => String(k.id) === currentContactId)) return null;
  const primary = options.find((k) => k.isPrimary);
  return primary ? String(primary.id) : String(options[0].id);
}

/** Política del motivo si sigue activa; si no, la predeterminada de su prioridad; null si ninguna. */
export function topicSlaPolicyId(
  topic: Pick<TicketTopicOption, "slaPolicyId" | "defaultPriority">,
  policies: readonly SlaPolicy[],
): string | null {
  if (topic.slaPolicyId && policies.some((p) => p.id === topic.slaPolicyId)) return String(topic.slaPolicyId);
  const byPriority = policies.find((p) => p.priority === topic.defaultPriority && p.isDefault);
  return byPriority ? String(byPriority.id) : null;
}
