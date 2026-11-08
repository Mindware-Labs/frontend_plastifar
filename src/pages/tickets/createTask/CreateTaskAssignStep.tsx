import { Calendar, UserCheck } from "lucide-react";
import { DatePicker } from "../../../components/ui/DatePicker";
import { Select } from "../../../components/ui/Select";
import type { TicketStaffOptionResponse } from "../../../types/api";
import { assigneeLabel, assigneeOptions } from "./createTaskModel";
import { CreateTaskPreview } from "./CreateTaskPreview";
import type { CreateTaskForm } from "./useCreateTaskForm";

interface CreateTaskAssignStepProps {
  form: CreateTaskForm;
  assignableStaff: TicketStaffOptionResponse[];
  currentStaffId: number;
  /** Fecha mínima del selector (hoy, AAAA-MM-DD). */
  minDate: string;
}

/** Segundo paso: vista previa, responsable (con autoasignación rápida) y fecha límite opcional. */
export function CreateTaskAssignStep({ form, assignableStaff, currentStaffId, minDate }: CreateTaskAssignStepProps) {
  const isSelfAssigned = form.assignedStaffId === String(currentStaffId);

  return (
    <>
      <CreateTaskPreview
        title={form.title}
        description={form.description}
        assigneeLabel={assigneeLabel(form.assignedStaffId, assignableStaff)}
        dueDate={form.dueDate}
        files={form.evidenceFiles}
      />

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <label htmlFor="task-assignee" className="font-heading text-[11px] font-semibold text-zinc-500">
            Asignar a
          </label>
          <button
            type="button"
            onClick={() => form.setAssignedStaffId(String(currentStaffId))}
            className={`inline-flex items-center gap-1 text-[11.5px] font-medium transition-colors ${
              isSelfAssigned
                ? "text-brand-red font-semibold cursor-default"
                : "text-zinc-500 hover:text-zinc-900 cursor-pointer hover:underline"
            }`}
          >
            <UserCheck className="size-3.5 text-brand-red" />
            {isSelfAssigned ? "Asignada a mí ✓" : "Autoasignarme a mí"}
          </button>
        </div>

        <Select
          id="task-assignee"
          value={form.assignedStaffId}
          onChange={(val: string) => form.setAssignedStaffId(val)}
          options={assigneeOptions(assignableStaff, currentStaffId)}
          size="sm"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="task-due-date"
          className="font-heading text-[11px] font-semibold text-zinc-500 flex items-center gap-1.5"
        >
          <Calendar className="size-3.5 text-zinc-400" />
          Fecha límite de entrega (opcional)
        </label>
        <DatePicker
          id="task-due-date"
          value={form.dueDate}
          minDate={minDate}
          onChange={(val) => form.setDueDate(val)}
          placeholder="Seleccionar fecha límite..."
          headerLabel="Fecha límite"
          align="center"
          state={form.dueDateIsPast ? "error" : "idle"}
          error={form.dueDateIsPast ? "La fecha límite no puede ser una fecha que ya pasó." : undefined}
        />
      </div>
    </>
  );
}
