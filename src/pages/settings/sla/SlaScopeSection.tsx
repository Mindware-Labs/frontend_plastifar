import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { SelectField, TextField, type FieldState } from "../../../components/ui/Field";
import { FormDivider } from "../../../components/ui/FormDivider";
import { SegmentedChoice } from "../../../components/ui/SegmentedChoice";
import type { SlaPolicyType } from "../../../types/settings";
import { PRIORITY_OPTIONS, SLA_TYPE_OPTIONS } from "./slaFormConstants";
import type { SlaFormValues } from "./slaFormModel";

interface SlaScopeSectionProps {
  control: Control<SlaFormValues>;
  register: UseFormRegister<SlaFormValues>;
  errors: FieldErrors<SlaFormValues>;
  stateOf: (field: keyof SlaFormValues) => FieldState;
  nameError: string | undefined;
  selectedType: SlaPolicyType;
}

export function SlaScopeSection({
  control,
  register,
  errors,
  stateOf,
  nameError,
  selectedType,
}: SlaScopeSectionProps) {
  return (
    <>
      <FormDivider title="Tipo y alcance" />

      <Controller
        name="type"
        control={control}
        render={({ field }) => (
          <SegmentedChoice
            label="Tipo de política SLA"
            required
            options={SLA_TYPE_OPTIONS}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            size="md"
          />
        )}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <TextField
            size="sm"
            label="Nombre de la política"
            placeholder={
              selectedType === "Tarea"
                ? "Ej. Tareas estándar · Normal"
                : "Ej. Alta · Atención prioritaria"
            }
            required
            data-skip-autofocus
            state={stateOf("name")}
            error={nameError}
            {...register("name")}
          />
        </div>
        <div>
          <Controller
            name="priority"
            control={control}
            render={({ field }) => (
              <SelectField
                size="sm"
                label="Prioridad"
                required
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                options={PRIORITY_OPTIONS}
                state={stateOf("priority")}
                error={errors.priority?.message}
              />
            )}
          />
        </div>
      </div>
    </>
  );
}
