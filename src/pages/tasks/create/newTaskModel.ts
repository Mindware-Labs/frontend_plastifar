import { buildValidationItems, type ValidationItem } from "../../../lib/validationItems.ts";
import type { TaskTemplate } from "../../../types/tasks";

export type NewTaskMode = "plantilla" | "cero";

/** Valor del selector de responsable que pide asignar por cola. */
export const AUTO_ASSIGN = "auto";

export interface NewTaskValues {
  templateId: number | null;
  title: string;
  instructions: string;
  /** Solo se usa fuera de un ticket. */
  departmentId: string;
  slaPolicyId: string;
  /** Vacío: sin asignar. */
  assignee: string;
}

export function emptyNewTask(): NewTaskValues {
  return {
    templateId: null,
    title: "",
    instructions: "",
    departmentId: "",
    slaPolicyId: "",
    assignee: AUTO_ASSIGN,
  };
}

/** La tarea toma todo de la plantilla; el responsable elegido se conserva. */
export function applyTemplate(values: NewTaskValues, template: TaskTemplate): NewTaskValues {
  return {
    ...values,
    templateId: template.id,
    title: template.title,
    instructions: template.instructions,
    departmentId: template.departmentId ? String(template.departmentId) : values.departmentId,
    slaPolicyId: template.slaPolicyId ? String(template.slaPolicyId) : "",
  };
}

export function filterTemplates(templates: readonly TaskTemplate[], search: string): TaskTemplate[] {
  const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const term = normalize(search.trim());
  if (!term) return [...templates];
  return templates.filter((t) => normalize(`${t.title} ${t.departmentName ?? ""}`).includes(term));
}

export function newTaskMissing(values: NewTaskValues, mode: NewTaskMode, inTicket: boolean): ValidationItem[] {
  const needsTemplate = mode === "plantilla" && values.templateId === null;
  return buildValidationItems([
    { id: "new-task-template", label: "Falta elegir la plantilla", short: "la plantilla", valid: !needsTemplate },
    { id: "new-task-title", label: "Falta el título de la tarea", short: "el título", valid: needsTemplate || values.title.trim() !== "" },
    {
      id: "new-task-instructions",
      label: "Faltan las instrucciones",
      short: "las instrucciones",
      valid: needsTemplate || values.instructions.trim() !== "",
    },
    {
      id: "new-task-sla",
      label: "Falta elegir la política SLA",
      short: "la política SLA",
      valid: needsTemplate || values.slaPolicyId !== "",
    },
    {
      id: "new-task-department",
      label: "Falta elegir el departamento",
      short: "el departamento",
      valid: inTicket || values.departmentId !== "",
    },
  ]);
}

interface TargetOptions {
  /** Dentro de un ticket el vínculo va en la ruta y los archivos se llaman distinto. */
  inTicket: boolean;
  ticketId: number | null;
  files: File[];
}

export function buildNewTaskForm(values: NewTaskValues, { inTicket, ticketId, files }: TargetOptions): FormData {
  const form = new FormData();
  if (values.templateId !== null) form.set("TaskTemplateId", String(values.templateId));
  form.set("Title", values.title.trim());
  form.set(inTicket ? "Description" : "Instructions", values.instructions.trim());
  // Dentro del ticket el departamento lo pone el servidor.
  if (!inTicket && values.departmentId) form.set("DepartmentId", values.departmentId);
  form.set("SlaPolicyId", values.slaPolicyId);
  if (values.assignee === AUTO_ASSIGN) form.set("AutoAssign", "true");
  else if (values.assignee) form.set("AssignedStaffId", values.assignee);
  if (!inTicket && ticketId !== null) form.set("TicketId", String(ticketId));
  for (const file of files) form.append(inTicket ? "EvidenceFiles" : "Files", file);
  return form;
}
