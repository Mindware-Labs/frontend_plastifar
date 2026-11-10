import type { SlaPolicy } from "../../../types/settings";
import type { Contact } from "../../../types/clients";
import type { EmailTaskPrefill, TaskDetail, UpdateTaskRequest } from "../../../types/tasks";
import { buildValidationItems, type ValidationItem } from "../../../lib/validationItems.ts";
import { dueDateToApi, parseDueDateFromApi, type TaskFormValues } from "../taskSchema.ts";

export const DUE_DATE_PAST_MESSAGE = "La fecha límite no puede ser una fecha que ya pasó.";

/** Id del contenedor de la política SLA: no es un campo enfocable, se lleva a la vista. */
export const SLA_FIELD_ID = "task-form-sla";

export function optionalId(value: string): number | null {
  return value === "" ? null : Number(value);
}

export function taskFormDefaults(task: TaskDetail | undefined, prefill: EmailTaskPrefill | undefined): TaskFormValues {
  const due = parseDueDateFromApi(task?.dueDate ?? null);
  return {
    title: task?.title ?? prefill?.title ?? "",
    instructions: task?.instructions ?? prefill?.instructions ?? "",
    departmentId: task ? String(task.departmentId) : "",
    assignedStaffId: task?.assignedStaffId ? String(task.assignedStaffId) : "",
    slaPolicyId: task?.slaPolicyId ? String(task.slaPolicyId) : "",
    status: task?.status === "EnProgreso" ? "EnProgreso" : "Pendiente",
    clientId: task?.clientId ? String(task.clientId) : "",
    contactId: task?.contactId ? String(task.contactId) : "",
    dueDate: due.date,
    dueTime: due.time,
  };
}

/** Sin cliente no se envía contacto aunque quede uno elegido. */
export function buildTaskUpdateRequest(values: TaskFormValues): UpdateTaskRequest {
  return {
    title: values.title.trim(),
    instructions: values.instructions.trim(),
    departmentId: Number(values.departmentId),
    assignedStaffId: optionalId(values.assignedStaffId),
    slaPolicyId: Number(values.slaPolicyId),
    status: values.status,
    clientId: optionalId(values.clientId),
    contactId: optionalId(values.clientId) == null ? null : optionalId(values.contactId),
    dueDate: dueDateToApi(values.dueDate, values.dueTime),
  };
}

interface CreateExtras {
  /** Correo de origen y los adjuntos suyos que se heredan. */
  prefill?: Pick<EmailTaskPrefill, "emailId">;
  inheritedAttachmentIds: number[];
  files: File[];
}

export function buildTaskCreateForm(values: TaskFormValues, { prefill, inheritedAttachmentIds, files }: CreateExtras): FormData {
  const form = new FormData();
  form.set("Title", values.title.trim());
  form.set("Instructions", values.instructions.trim());
  form.set("DepartmentId", values.departmentId);
  form.set("SlaPolicyId", values.slaPolicyId);
  const assignee = optionalId(values.assignedStaffId);
  const client = optionalId(values.clientId);
  const contact = client == null ? null : optionalId(values.contactId);
  if (assignee != null) form.set("AssignedStaffId", String(assignee));
  if (client != null) form.set("ClientId", String(client));
  if (contact != null) form.set("ContactId", String(contact));
  const due = dueDateToApi(values.dueDate, values.dueTime);
  if (due) form.set("DueDate", due);
  form.set("Status", values.status);
  if (prefill) {
    form.set("EmailId", String(prefill.emailId));
    for (const id of inheritedAttachmentIds) form.append("EmailAttachmentIds", String(id));
  }
  for (const file of files) form.append("Files", file);
  return form;
}

/** Adjuntos del correo que se heredan de entrada: los disponibles y no peligrosos. */
export function initialInheritedIds(prefill: Pick<EmailTaskPrefill, "attachments"> | undefined): number[] {
  return (prefill?.attachments ?? []).filter((file) => file.available && !file.dangerous).map((file) => file.id);
}

/** En edición, el contacto guardado mientras llega la lista del cliente. */
export function placeholderContact(task: TaskDetail): Contact | null {
  if (!task.contactId || !task.contactName) return null;
  return {
    id: task.contactId,
    clientId: task.clientId ?? 0,
    firstName: task.contactName,
    lastName: "",
    email: null,
    phone: null,
    position: null,
    isPrimary: true,
    isActive: true,
  };
}

/** El principal; si no hay, el único contacto. */
export function suggestedContact(contacts: readonly Contact[]): Contact | undefined {
  return contacts.find((contact) => contact.isPrimary) ?? (contacts.length === 1 ? contacts[0] : undefined);
}

/** La política de la tarea, o la de su prioridad (primero la predeterminada); null deja la general. */
export function taskSlaPolicyChoice(
  sorted: readonly SlaPolicy[],
  task: Pick<TaskDetail, "slaPolicyId" | "priority"> | undefined,
): string | null {
  if (task?.slaPolicyId && sorted.some((p) => p.id === task.slaPolicyId)) return String(task.slaPolicyId);
  if (task) {
    const match =
      sorted.find((p) => p.priority === task.priority && p.isDefault) ?? sorted.find((p) => p.priority === task.priority);
    if (match) return String(match.id);
  }
  return null;
}

/** El error de la API sobre la fecha límite se muestra en su campo, no arriba. */
export function isDueDateApiError(message: string): boolean {
  return message.includes("fecha límite") || message.includes("fecha que ya pasó");
}

export function localIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

interface MissingInput {
  title: string;
  instructions: string;
  departmentId: string;
  slaPolicyId: string;
  isEdit: boolean;
  dueDateIsPast: boolean;
  assignmentProblem: string | null;
}

/** Lo que falta para guardar; la fecha pasada solo bloquea al crear. */
export function taskFormMissing(input: MissingInput): ValidationItem[] {
  return buildValidationItems([
    { id: "title", label: "Falta el título de la tarea", short: "el título", valid: input.title.trim().length > 0 },
    {
      id: "instructions",
      label: "Faltan las instrucciones",
      short: "las instrucciones",
      valid: input.instructions.trim().length > 0,
    },
    {
      id: "departmentId",
      label: "Falta elegir el departamento",
      short: "el departamento",
      valid: input.departmentId.trim().length > 0,
    },
    { id: SLA_FIELD_ID, label: "Falta elegir la política SLA", short: "la política SLA", valid: input.slaPolicyId.trim().length > 0 },
    {
      id: "task-assigned-staff",
      label: input.assignmentProblem ?? "",
      short: "el colaborador asignado",
      valid: input.assignmentProblem === null,
    },
    ...(!input.isEdit
      ? [
          {
            id: "dueDate",
            label: "La fecha límite no puede ser una fecha que ya pasó",
            short: "una fecha límite válida",
            valid: !input.dueDateIsPast,
          },
        ]
      : []),
  ]);
}
