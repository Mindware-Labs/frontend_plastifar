import { Controller, type Control, type FieldErrors, type UseFormSetValue } from "react-hook-form";
import { DateField, SelectField, type FieldState } from "../../../components/ui/Field";
import { TASK_STATUS_EDIT_OPTIONS } from "../taskCells";
import type { TaskFormValues } from "../taskSchema";
import { TaskFormSectionDivider } from "./taskFormParts";

interface TaskPlanningSectionProps {
  control: Control<TaskFormValues>;
  errors: FieldErrors<TaskFormValues>;
  stateOf: (field: keyof TaskFormValues) => FieldState;
  setValue: UseFormSetValue<TaskFormValues>;
  isEdit: boolean;
  /** Al crear no se ofrecen días pasados. */
  todayIso: string;
  dueTimeValue: string;
}

/** Fecha y hora límite (opcionales) y estado de la tarea. */
export function TaskPlanningSection({
  control,
  errors,
  stateOf,
  setValue,
  isEdit,
  todayIso,
  dueTimeValue,
}: TaskPlanningSectionProps) {
  return (
    <>
      <TaskFormSectionDivider title="Planificación" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Controller
          control={control}
          name="dueDate"
          render={({ field }) => (
            <DateField
              id="dueDate"
              label="Fecha y hora límite"
              placeholder="Sin fecha límite"
              value={field.value}
              minDate={!isEdit ? todayIso : undefined}
              onChange={(date) => {
                field.onChange(date);
                if (!date) setValue("dueTime", "");
              }}
              showTime
              timeValue={dueTimeValue}
              onTimeChange={(time) => {
                setValue("dueTime", time, { shouldValidate: true });
              }}
              error={errors.dueDate?.message ?? errors.dueTime?.message}
              state={errors.dueDate || errors.dueTime ? "error" : stateOf("dueDate")}
              hint={<span className="block whitespace-nowrap">Opcional. Fecha y hora compromiso.</span>}
            />
          )}
        />

        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <SelectField
              size="sm"
              label={isEdit ? "Estado de la tarea" : "Estado inicial"}
              required
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              options={TASK_STATUS_EDIT_OPTIONS}
              hint={
                isEdit ? (
                  <span className="block whitespace-nowrap">Completar o cancelar se hace desde la ficha</span>
                ) : (
                  <span className="block whitespace-nowrap">Por defecto Pendiente. Se notifica al responsable.</span>
                )
              }
              state={stateOf("status")}
              error={errors.status?.message}
            />
          )}
        />
      </div>
    </>
  );
}
