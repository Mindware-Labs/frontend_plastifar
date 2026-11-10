import { staffSelectOptions } from "../../../lib/staffOptions.ts";
import { buildValidationItems, type ValidationItem } from "../../../lib/validationItems.ts";
import type { TicketStaffOptionResponse } from "../../../types/api";

export const CREATE_TASK_STEPS = [
  { id: 0 as const, title: "Detalle", subtitle: "Título e instrucciones" },
  { id: 1 as const, title: "Asignación y fecha", subtitle: "Responsable y plazo" },
] as const;

export type CreateTaskStep = (typeof CREATE_TASK_STEPS)[number]["id"];

export const TITLE_REQUIRED = "Título requerido";

export interface CreateTaskValues {
  title: string;
  description: string;
  /** Vacío: sin asignar. */
  assignedStaffId: string;
  /** AAAA-MM-DD o vacío. */
  dueDate: string;
  evidenceFiles: File[];
}

/** Lo que falta para avanzar o crear: el título y, si hay fecha límite, que no haya pasado. */
export function createTaskMissingItems(title: string, dueDateIsPast: boolean): ValidationItem[] {
  return buildValidationItems([
    { id: "task-title", label: "Falta el título de la tarea", short: "el título", valid: title.trim().length > 0 },
    {
      id: "task-due-date",
      label: "La fecha límite no puede ser una fecha que ya pasó",
      short: "una fecha límite válida",
      valid: !dueDateIsPast,
    },
  ]);
}

/** Fecha local AAAA-MM-DD, la mínima que acepta el selector de fecha límite. */
export function localDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function assigneeLabel(assignedStaffId: string, staff: TicketStaffOptionResponse[]): string {
  if (assignedStaffId === "") return "Sin asignar";
  return staff.find((s) => String(s.id) === assignedStaffId)?.fullName ?? "Colaborador";
}

/** Opciones del responsable; la persona actual se marca con «(Tú)». */
export function assigneeOptions(staff: TicketStaffOptionResponse[], currentStaffId: number, selectedValue = "") {
  return [
    { value: "", label: "Sin asignar (cualquiera del equipo)" },
    ...staffSelectOptions(staff, { currentStaffId, selectedValue }),
  ];
}

/** Cuerpo multipart de la tarea; la fecha límite vence al final del día local. */
export function buildCreateTaskFormData({ title, description, assignedStaffId, dueDate, evidenceFiles }: CreateTaskValues): FormData {
  const formData = new FormData();
  formData.append("Title", title.trim());
  if (description.trim()) formData.append("Description", description.trim());
  if (assignedStaffId) formData.append("AssignedStaffId", assignedStaffId);
  if (dueDate) formData.append("DueDate", new Date(`${dueDate}T23:59:59`).toISOString());
  evidenceFiles.forEach((f) => formData.append("EvidenceFiles", f));
  return formData;
}
