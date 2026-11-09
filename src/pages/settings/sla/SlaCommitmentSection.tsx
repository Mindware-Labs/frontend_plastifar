import type { RefObject } from "react";
import { Controller, type Control, type FieldErrors, type UseFormSetValue } from "react-hook-form";
import { FormDivider } from "../../../components/ui/FormDivider";
import { DurationField } from "./DurationField";
import type { SlaFormValues } from "./slaFormModel";

interface SlaCommitmentSectionProps {
  control: Control<SlaFormValues>;
  setValue: UseFormSetValue<SlaFormValues>;
  errors: FieldErrors<SlaFormValues>;
  resolutionUnit: SlaFormValues["resolutionUnit"];
  plazoInputAnchorRef: RefObject<HTMLDivElement | null>;
  simulationOpen: boolean;
  simulationDisabled: boolean;
  onToggleSimulation: () => void;
}

export function SlaCommitmentSection({
  control,
  setValue,
  errors,
  resolutionUnit,
  plazoInputAnchorRef,
  simulationOpen,
  simulationDisabled,
  onToggleSimulation,
}: SlaCommitmentSectionProps) {
  return (
    <>
      <FormDivider title="Compromiso de tiempo" />

      <Controller
        name="resolutionQty"
        control={control}
        render={({ field }) => (
          <DurationField
            label="Plazo de resolución / cumplimiento"
            required
            value={field.value}
            unit={resolutionUnit}
            onValueChange={(val) => field.onChange(val)}
            onUnitChange={(u) => setValue("resolutionUnit", u, { shouldValidate: true })}
            error={errors.resolutionQty?.message}
            inputAnchorRef={plazoInputAnchorRef}
            simulationControl={{
              active: simulationOpen,
              disabled: simulationDisabled,
              onToggle: onToggleSimulation,
            }}
          />
        )}
      />
    </>
  );
}
