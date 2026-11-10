import { Controller, useWatch, type Control, type FieldErrors } from "react-hook-form";
import { AssigneeStaffSelect } from "../../../components/app/AssigneeStaffSelect";
import { SelectField, type FieldState } from "../../../components/ui/Field";
import type { SelectOption } from "../../../components/ui/Select";
import type { TicketStaffOptionResponse } from "../../../types/api";
import type { TaskFormValues } from "../taskSchema";
import { TaskFormSectionDivider } from "./taskFormParts";

interface TaskAssignmentSectionProps {
  control: Control<TaskFormValues>;
  errors: FieldErrors<TaskFormValues>;
  stateOf: (field: keyof TaskFormValues) => FieldState;
  /** 0 sin sesión de colaborador: entonces no se ofrece autoasignarse. */
  currentStaffId: number;
  departmentOptions: SelectOption[];
  assignableStaff: readonly TicketStaffOptionResponse[];
  loadingStaff: boolean;
  assignmentProblem: string | null;
  /** Al elegir responsable, para proponer su departamento. */
  onAssigneeChosen: (staffId: string) => void;
  onDepartmentChosen: () => void;
}

/** Departamento primero y responsable con el mismo patrón que el alta de tickets. */
export function TaskAssignmentSection({
  control,
  errors,
  stateOf,
  currentStaffId,
  departmentOptions,
  assignableStaff,
  loadingStaff,
  assignmentProblem,
  onAssigneeChosen,
  onDepartmentChosen,
}: TaskAssignmentSectionProps) {
  const departmentId = useWatch({ control, name: "departmentId" }) ?? "";
  const departmentName = departmentOptions.find((option) => option.value === departmentId)?.label;

  return (
    <>
      <TaskFormSectionDivider title="Asignación y área" />

      <Controller
        control={control}
        name="departmentId"
        render={({ field }) => (
          <SelectField
            id="departmentId"
            size="sm"
            label="Departamento"
            required
            value={field.value}
            onChange={(value) => {
              onDepartmentChosen();
              field.onChange(value);
            }}
            onBlur={field.onBlur}
            options={departmentOptions}
            placeholder="Elige departamento"
            searchable
            state={stateOf("departmentId")}
            error={errors.departmentId?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="assignedStaffId"
        render={({ field }) => (
          <AssigneeStaffSelect
            id="task-assigned-staff"
            assignableStaff={assignableStaff}
            departmentId={departmentId}
            departmentName={departmentName}
            value={field.value}
            onChange={(value) => {
              field.onChange(value);
              onAssigneeChosen(value);
            }}
            onBlur={field.onBlur}
            currentStaffId={currentStaffId}
            assignmentProblem={assignmentProblem}
            loading={loadingStaff}
            placeholder="Sin asignar"
            emptyOptionLabel="Sin asignar"
          />
        )}
      />
    </>
  );
}
