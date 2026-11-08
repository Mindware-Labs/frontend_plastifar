import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { Alert } from "../../../components/ui/Alert";
import { ChoiceTileGroup } from "../../../components/ui/ChoiceTileGroup";
import { SelectField, TextAreaField } from "../../../components/ui/Field";
import { FormSection } from "../../../components/ui/FormSection";
import { CLAIM_TEXTAREA_CLASS, CLAIM_TEXTAREA_LINE_MIN_PX } from "./claimFormParts";
import { CLAIM_YES_NO_OPTIONS, qualityIntentOptions } from "./claimOptions";
import type { ClaimFormValues, QualityIntent } from "./claimSchema";

interface ClaimQualityStepProps {
  control: Control<ClaimFormValues>;
  register: UseFormRegister<ClaimFormValues>;
  errors: FieldErrors<ClaimFormValues>;
  qualityIntent: QualityIntent;
  /** Permiso «Tratar reclamaciones»: sin él solo se puede dejar Calidad para después. */
  canTreat: boolean;
}

const textAreaProps = { rows: 1, autoGrow: true, minHeightPx: CLAIM_TEXTAREA_LINE_MIN_PX, className: CLAIM_TEXTAREA_CLASS };

/** Paso 5: sección IV (tratamiento de Calidad), que se completa ahora o se deja para después. */
export function ClaimQualityStep({ control, register, errors, qualityIntent, canTreat }: ClaimQualityStepProps) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 animate-plf-fade text-left">
      <FormSection title="IV. Tratamiento (Departamento de Calidad)">
        <p className="text-[12px] leading-relaxed text-zinc-500">
          El formulario principal ya quedó listo. Indica si completarás Calidad en este paso o si no aplica ahora.
        </p>
        {!canTreat && (
          <Alert variant="info">
            Tu rol no incluye «Tratar reclamaciones». Solo puedes registrar que Calidad no se completa en este paso.
          </Alert>
        )}
        <Controller
          name="qualityIntent"
          control={control}
          render={({ field }) => (
            <ChoiceTileGroup
              legend="¿Completar apartado de Calidad?"
              required
              columns={2}
              reserveSearchSlot
              selectionNoun={{ one: "opción", other: "opciones" }}
              options={qualityIntentOptions(canTreat)}
              value={field.value ? [field.value] : []}
              onChange={(next) => {
                // Selección única: la última marcada; volver a pulsarla la desmarca.
                const picked = next.length === 0 ? "" : next[next.length - 1]!;
                field.onChange(picked === field.value ? "" : picked);
              }}
              onBlur={field.onBlur}
              error={errors.qualityIntent?.message}
            />
          )}
        />

        {qualityIntent === "waive" && (
          <p className="rounded-lg border border-zinc-200/80 bg-zinc-50/80 px-3 py-2.5 text-[12px] leading-relaxed text-zinc-600">
            Quedará registrado que no se requiere llenar Calidad en este paso. El departamento puede completar la sección IV
            más adelante.
          </p>
        )}

        {qualityIntent === "fill" && canTreat && (
          <div className="space-y-3 border-t border-zinc-100 pt-3">
            <TextAreaField
              label="Primera respuesta como corrección"
              required
              {...textAreaProps}
              placeholder="Qué se hizo de inmediato: reposición, nota de crédito, recogida…"
              error={errors.firstResponseCorrection?.message}
              {...register("firstResponseCorrection")}
            />
            <YesNoField
              control={control}
              name="requiresCorrectiveAction"
              label="Se requiere acción correctiva"
              hint="Con «Sí», la reclamación no se cierra hasta que exista una HCA ligada al ticket."
              error={errors.requiresCorrectiveAction?.message}
            />
            <TextAreaField
              label="Resultados del análisis de causa raíz"
              {...textAreaProps}
              placeholder="Opcional en este paso"
              error={errors.rootCauseAnalysis?.message}
              {...register("rootCauseAnalysis")}
            />
            <TextAreaField
              label="Acciones correctivas y/o preventivas"
              {...textAreaProps}
              placeholder="Opcional en este paso"
              error={errors.correctiveActions?.message}
              {...register("correctiveActions")}
            />
            <YesNoField
              control={control}
              name="customerSatisfied"
              label="¿Cliente satisfecho?"
              error={errors.customerSatisfied?.message}
            />
            <TextAreaField
              label="Observaciones"
              {...textAreaProps}
              placeholder="Opcional"
              error={errors.treatmentObservations?.message}
              {...register("treatmentObservations")}
            />
          </div>
        )}
      </FormSection>
    </div>
  );
}

interface YesNoFieldProps {
  control: Control<ClaimFormValues>;
  name: "requiresCorrectiveAction" | "customerSatisfied";
  label: string;
  hint?: string;
  error: string | undefined;
}

function YesNoField({ control, name, label, hint, error }: YesNoFieldProps) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <SelectField
          size="sm"
          label={label}
          required
          name={field.name}
          value={field.value}
          onChange={field.onChange}
          onBlur={field.onBlur}
          options={CLAIM_YES_NO_OPTIONS}
          hint={hint}
          error={error}
        />
      )}
    />
  );
}
