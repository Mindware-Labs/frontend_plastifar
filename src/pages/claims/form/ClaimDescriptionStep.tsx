import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { DateField, SelectField, TextAreaField, TextField, type FieldState } from "../../../components/ui/Field";
import { FormSection } from "../../../components/ui/FormSection";
import { today } from "../../../lib/quality";
import { CLAIM_TEXTAREA_CLASS, CLAIM_TEXTAREA_LINE_MIN_PX } from "./claimFormParts";
import { CURRENCY_OPTIONS } from "./claimOptions";
import type { ClaimFormValues } from "./claimSchema";

interface ClaimDescriptionStepProps {
  control: Control<ClaimFormValues>;
  register: UseFormRegister<ClaimFormValues>;
  errors: FieldErrors<ClaimFormValues>;
  stateOf: (field: keyof ClaimFormValues) => FieldState;
  /** Alguna línea lleva precio: la moneda pasa a ser obligatoria. */
  anyPrice: boolean;
  /** La fecha de la reclamación acota el primer contacto. */
  claimDate: string;
}

/** Paso 4: sección III (unidades a retornar, moneda, descripción, comentarios y fechas de recepción). */
export function ClaimDescriptionStep({ control, register, errors, stateOf, anyPrice, claimDate }: ClaimDescriptionStepProps) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 animate-plf-fade text-left">
      <FormSection title="III. Descripción de la reclamación">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <TextField
            size="sm"
            label="Cantidad de unidades a retornar"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="Opcional"
            state={stateOf("unitsToReturn")}
            error={errors.unitsToReturn?.message}
            {...register("unitsToReturn")}
          />
          <Controller
            name="currency"
            control={control}
            render={({ field }) => (
              <SelectField
                size="sm"
                label="Moneda"
                required={anyPrice}
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                options={CURRENCY_OPTIONS}
                error={errors.currency?.message}
                hint={anyPrice ? undefined : "Solo cuenta si alguna línea lleva precio."}
              />
            )}
          />
        </div>
        <TextAreaField
          label="Descripción"
          required
          rows={1}
          autoGrow
          minHeightPx={CLAIM_TEXTAREA_LINE_MIN_PX}
          className={CLAIM_TEXTAREA_CLASS}
          placeholder="Qué recibió el cliente, qué esperaba y qué pide"
          error={errors.description?.message}
          {...register("description")}
        />
        <TextAreaField
          label="Comentarios"
          rows={1}
          autoGrow
          minHeightPx={CLAIM_TEXTAREA_LINE_MIN_PX}
          className={CLAIM_TEXTAREA_CLASS}
          placeholder="Opcional"
          error={errors.comments?.message}
          {...register("comments")}
        />
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Controller
            name="receivedAt"
            control={control}
            render={({ field }) => (
              <DateField
                label="Fecha de quien recibe"
                value={field.value}
                onChange={field.onChange}
                name={field.name}
                maxDate={today()}
                placeholder="Seleccionar fecha…"
                headerLabel="Recepción"
                hint="Si queda vacía, se usa la fecha de hoy al guardar."
                state={stateOf("receivedAt")}
                error={errors.receivedAt?.message}
              />
            )}
          />
          <Controller
            name="firstCustomerContactAt"
            control={control}
            render={({ field }) => (
              <DateField
                label="Primer contacto con el cliente"
                value={field.value}
                onChange={field.onChange}
                name={field.name}
                maxDate={today()}
                minDate={claimDate || undefined}
                placeholder="Opcional…"
                headerLabel="Primer contacto"
                hint="No anterior a la fecha de la reclamación."
                state={stateOf("firstCustomerContactAt")}
                error={errors.firstCustomerContactAt?.message}
              />
            )}
          />
        </div>
      </FormSection>
    </div>
  );
}
