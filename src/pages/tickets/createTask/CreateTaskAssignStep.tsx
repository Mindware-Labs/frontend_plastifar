import { Calendar } from "lucide-react";
import { useMemo } from "react";
import { AssigneeStaffSelect } from "../../../components/app/AssigneeStaffSelect";
import { DatePicker } from "../../../components/ui/DatePicker";
import type { TicketStaffOptionResponse } from "../../../types/api";
import { assignmentConflict } from "../../../lib/staffOptions";
import { assigneeLabel } from "./createTaskModel";
import { CreateTaskPreview } from "./CreateTaskPreview";
import type { CreateTaskForm } from "./useCreateTaskForm";

interface CreateTaskAssignStepProps {
  form: CreateTaskForm;
  assignableStaff: TicketStaffOptionResponse[];
  currentStaffId: number;
  ticketDepartmentId?: number | null;
  ticketDepartmentName?: string | null;
  /** Fecha mínima del selector (hoy, AAAA-MM-DD). */
  minDate: string;
}

/** Segundo paso: vista previa, responsable (con autoasignación rápida) y fecha límite opcional. */
export function CreateTaskAssignStep({
  form,
  assignableStaff,
  currentStaffId,
  ticketDepartmentId,
  ticketDepartmentName,
  minDate,
}: CreateTaskAssignStepProps) {
  const departmentId = ticketDepartmentId != null ? String(ticketDepartmentId) : "";
  const assignmentProblem = useMemo(() => {
    const departments =
      ticketDepartmentId != null
        ? [{ id: ticketDepartmentId, name: ticketDepartmentName ?? "el departamento del ticket" }]
        : [];
    return assignmentConflict(assignableStaff, departments, departmentId || undefined, form.assignedStaffId || undefined);
  }, [assignableStaff, departmentId, form.assignedStaffId, ticketDepartmentId, ticketDepartmentName]);

  return (
    <>
      <CreateTaskPreview
        title={form.title}
        description={form.description}
        assigneeLabel={assigneeLabel(form.assignedStaffId, assignableStaff)}
        dueDate={form.dueDate}
        files={form.evidenceFiles}
      />

      <AssigneeStaffSelect
        id="task-assignee"
        label="Asignar a"
        assignableStaff={assignableStaff}
        departmentId={departmentId}
        departmentName={ticketDepartmentName}
        value={form.assignedStaffId}
        onChange={form.setAssignedStaffId}
        currentStaffId={currentStaffId}
        assignmentProblem={assignmentProblem}
        placeholder="Sin asignar (cualquiera del equipo)"
        emptyOptionLabel="Sin asignar (cualquiera del equipo)"
      />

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
