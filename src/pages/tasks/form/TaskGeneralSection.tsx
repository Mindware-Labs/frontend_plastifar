import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { SlaPolicyField } from "../../../components/app/SlaPolicyField";
import { TextAreaField, TextField, type FieldState } from "../../../components/ui/Field";
import type { SlaPolicy } from "../../../types/settings";
import type { TaskFormValues } from "../taskSchema";
import { TaskFormSectionDivider } from "./taskFormParts";
import { SLA_FIELD_ID } from "./taskFormModel";

const MAX_INSTRUCTIONS = 8000;
const INSTRUCTIONS_WARNING = 7500;

interface TaskGeneralSectionProps {
  control: Control<TaskFormValues>;
  register: UseFormRegister<TaskFormValues>;
  errors: FieldErrors<TaskFormValues>;
  stateOf: (field: keyof TaskFormValues) => FieldState;
  instructionsLength: number;
  slaPolicies: SlaPolicy[];
  slaPoliciesLoading: boolean;
}

/** Título, instrucciones (crecen con el texto) y política SLA. */
export function TaskGeneralSection({
  control,
  register,
  errors,
  stateOf,
  instructionsLength,
  slaPolicies,
  slaPoliciesLoading,
}: TaskGeneralSectionProps) {
  return (
    <>
      <TaskFormSectionDivider title="Información general" />

      <TextField
        size="sm"
        id="title"
        label="Título de la tarea"
        required
        maxLength={200}
        placeholder="Qué hay que hacer"
        state={stateOf("title")}
        error={errors.title?.message}
        {...register("title")}
      />

      <TextAreaField
        id="instructions"
        label="Instrucciones"
        required
        autoGrow
        minHeightPx={38}
        maxLength={MAX_INSTRUCTIONS}
        className="min-h-0 resize-none overflow-hidden text-[12.5px] py-2 leading-relaxed [field-sizing:content]"
        placeholder="Detalla qué debe ejecutarse, pasos específicos o criterios de aceptación…"
        hint={
          <span className="flex items-center justify-between text-[11px] text-zinc-400">
            <span>Instrucciones y alcance para quien reciba la tarea</span>
            <span className={`tabular-nums ${instructionsLength > INSTRUCTIONS_WARNING ? "text-brand-red font-medium" : ""}`}>
              {instructionsLength} / {MAX_INSTRUCTIONS}
            </span>
          </span>
        }
        error={errors.instructions?.message}
        {...register("instructions")}
      />

      <div id={SLA_FIELD_ID}>
        <Controller
          name="slaPolicyId"
          control={control}
          render={({ field }) => (
            <SlaPolicyField
              embeddedSection
              sectionBorder
              required
              policies={slaPolicies}
              loading={slaPoliciesLoading}
              value={field.value}
              onChange={field.onChange}
              error={errors.slaPolicyId?.message}
              state={stateOf("slaPolicyId")}
            />
          )}
        />
      </div>
    </>
  );
}
