import { AlertOctagon, AlertTriangle, Flag, ListTodo, Timer } from "lucide-react";
import type { RefObject } from "react";
import { LookupField, TextAreaField } from "../../../components/ui/Field";
import { autoResizeTextarea } from "../../../lib/autoResizeTextarea";
import { resolveStaffLabel, searchActiveStaff } from "../../../lib/lookups";
import type { TaskPriority } from "../../../types/tasks";
import { TaskFormSectionDivider } from "../form/taskFormParts";
import { BulkChoiceGroup, type BulkChoice } from "./BulkChoiceGroup";
import type { BulkModalMode, BulkTaskStatus } from "./bulkTaskModel";
import type { BulkTaskForm } from "./useBulkTaskForm";

const TEXTAREA_MIN_PX = 56;

const PRIORITY_ITEMS: BulkChoice<TaskPriority>[] = [
  { value: "Emergencia", label: "Emergencia", icon: AlertOctagon, activeColor: "text-brand-red" },
  { value: "Alta", label: "Alta", icon: AlertTriangle, activeColor: "text-amber-500" },
  { value: "Normal", label: "Normal", icon: Flag, activeColor: "text-blue-500" },
  { value: "Baja", label: "Baja", icon: Flag, activeColor: "text-zinc-400" },
];

const STATUS_ITEMS: BulkChoice<BulkTaskStatus>[] = [
  { value: "Pendiente", label: "Pendiente", icon: ListTodo, activeColor: "text-zinc-600" },
  { value: "EnProgreso", label: "En progreso", icon: Timer, activeColor: "text-amber-600" },
];

interface BulkTaskFieldsProps {
  mode: BulkModalMode;
  form: BulkTaskForm;
  /** Textarea de completar o cancelar, para medirlo al abrir. */
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}

/** El único dato que pide cada acción: responsable, prioridad, estado, comentario de cierre o motivo. */
export function BulkTaskFields({ mode, form, textareaRef }: BulkTaskFieldsProps) {
  switch (mode) {
    case "asignar":
      return (
        <>
          <TaskFormSectionDivider title="Responsable" tight />
          <LookupField
            size="sm"
            label="Colaborador responsable"
            value={form.staffId}
            onChange={(val) => form.setStaffId(val)}
            search={searchActiveStaff}
            resolveSelectedLabel={resolveStaffLabel}
            placeholder="Sin asignar"
            searchPlaceholder="Buscar colaborador…"
            clearLabel="Sin asignar"
            hint="Deja vacío este campo si deseas dejar las tareas sin asignar."
          />
        </>
      );
    case "prioridad":
      return (
        <>
          <TaskFormSectionDivider title="Nivel de prioridad" tight />
          <BulkChoiceGroup
            label="Prioridad"
            items={PRIORITY_ITEMS}
            value={form.priority}
            onChange={form.setPriority}
            gridClass="grid-cols-2 sm:grid-cols-4"
          />
        </>
      );
    case "estado":
      return (
        <>
          <TaskFormSectionDivider title="Estado operativo" tight />
          <BulkChoiceGroup label="Estado" items={STATUS_ITEMS} value={form.status} onChange={form.setStatus} gridClass="grid-cols-2" />
        </>
      );
    case "completar":
      return (
        <>
          <TaskFormSectionDivider title="Resolución" tight />
          <TextAreaField
            id="bulk-task-comment"
            ref={textareaRef}
            rows={1}
            required
            label="Comentario de cierre"
            placeholder="Indica qué se ejecutó y cómo quedaron las tareas seleccionadas…"
            value={form.comment}
            error={form.fieldError ?? undefined}
            className="resize-none overflow-hidden"
            onChange={(e) => {
              form.changeComment(e.target.value);
              autoResizeTextarea(e.target, TEXTAREA_MIN_PX);
            }}
            hint={
              <span className="flex items-center justify-between text-[11px] text-zinc-400">
                <span className={form.fieldError ? "text-brand-red font-medium" : ""}>
                  {form.fieldError ?? "El comentario de cierre es obligatorio para registrar la resolución"}
                </span>
                <span className={`tabular-nums ${form.comment.length > 3800 ? "text-brand-red font-medium" : ""}`}>
                  {form.comment.length} / 4000
                </span>
              </span>
            }
          />
        </>
      );
    case "cancelar":
      return (
        <>
          <TaskFormSectionDivider title="Motivo de cancelación" tight />
          <TextAreaField
            id="bulk-task-reason"
            ref={textareaRef}
            rows={1}
            required
            label="Motivo de la cancelación"
            placeholder="Indica la razón por la que se cancelan las tareas seleccionadas…"
            value={form.reason}
            error={form.fieldError ?? undefined}
            onChange={(e) => {
              form.changeReason(e.target.value);
              autoResizeTextarea(e.target, TEXTAREA_MIN_PX);
            }}
            hint="Se requiere un motivo explicativo de al menos 5 caracteres."
          />
        </>
      );
  }
}
