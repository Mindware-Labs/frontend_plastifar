import { AlertCircle, UserCheck } from "lucide-react";
import { Controller, type Control, type FieldErrors } from "react-hook-form";
import { SelectField, type FieldState } from "../../../components/ui/Field";
import { LookupSelect } from "../../../components/ui/LookupSelect";
import type { SelectOption } from "../../../components/ui/Select";
import { resolveStaffLabel, searchActiveStaff } from "../../../lib/lookups";
import type { TaskFormValues } from "../taskSchema";
import { TaskFormSectionDivider } from "./taskFormParts";

interface TaskAssignmentSectionProps {
  control: Control<TaskFormValues>;
  errors: FieldErrors<TaskFormValues>;
  stateOf: (field: keyof TaskFormValues) => FieldState;
  /** 0 sin sesión de colaborador: entonces no se ofrece autoasignarse. */
  currentStaffId: number;
  departmentOptions: SelectOption[];
  /** Al elegir responsable, para proponer su departamento. */
  onAssigneeChosen: (staffId: string) => void;
  onDepartmentChosen: () => void;
}

/** Responsable (con atajo para autoasignarse) y departamento de la tarea. */
export function TaskAssignmentSection({
  control,
  errors,
  stateOf,
  currentStaffId,
  departmentOptions,
  onAssigneeChosen,
  onDepartmentChosen,
}: TaskAssignmentSectionProps) {
  return (
    <>
      <TaskFormSectionDivider title="Asignación y área" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Controller
          control={control}
          name="assignedStaffId"
          render={({ field }) => {
            const isSelfAssigned = currentStaffId > 0 && field.value === String(currentStaffId);
            const assigneeState = errors.assignedStaffId ? "error" : stateOf("assignedStaffId");

            return (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="task-assigned-staff" className="font-heading text-[11.5px] font-semibold text-faint">
                    Asignado a
                  </label>
                  {currentStaffId > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        field.onChange(String(currentStaffId));
                        onAssigneeChosen(String(currentStaffId));
                      }}
                      className={`inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium transition-colors ${
                        isSelfAssigned
                          ? "cursor-default font-semibold text-brand-red"
                          : "cursor-pointer text-zinc-500 hover:text-zinc-900 hover:underline"
                      }`}
                    >
                      <UserCheck className="size-3.5 text-brand-red" aria-hidden />
                      {isSelfAssigned ? "Asignado a mí ✓" : "Autoasignarme a mí"}
                    </button>
                  )}
                </div>
                <LookupSelect
                  id="task-assigned-staff"
                  size="sm"
                  value={field.value}
                  onChange={(value) => {
                    field.onChange(value);
                    onAssigneeChosen(value);
                  }}
                  onBlur={field.onBlur}
                  search={searchActiveStaff}
                  resolveSelectedLabel={resolveStaffLabel}
                  placeholder="Sin asignar"
                  searchPlaceholder="Buscar colaborador…"
                  clearLabel="Sin asignar"
                  state={assigneeState}
                  aria-invalid={assigneeState === "error"}
                />
                {errors.assignedStaffId?.message && (
                  <p className="flex items-center gap-1.5 text-[11px] font-medium leading-none text-brand-red-dark">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span className="truncate">{errors.assignedStaffId.message}</span>
                  </p>
                )}
              </div>
            );
          }}
        />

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
      </div>
    </>
  );
}
