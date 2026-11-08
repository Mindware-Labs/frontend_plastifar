import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { Logo } from "../../../components/Logo";
import { DateField, TextField, type FieldState } from "../../../components/ui/Field";
import { formatPhoneNumber } from "../../../lib/format";
import { today } from "../../../lib/quality";
import { ClaimFormDivider, StaticField } from "./claimFormParts";
import type { ClaimFormValues } from "./claimSchema";

interface GeneralInfoStepProps {
  control: Control<ClaimFormValues>;
  register: UseFormRegister<ClaimFormValues>;
  errors: FieldErrors<ClaimFormValues>;
  stateOf: (field: keyof ClaimFormValues) => FieldState;
  formHostKind: "ticket" | "task";
  caseCode: string;
  clientName: string;
}

/** Paso 1: código y fecha del caso, y la sección I (empresa, país, contacto y teléfonos). */
export function GeneralInfoStep({ control, register, errors, stateOf, formHostKind, caseCode, clientName }: GeneralInfoStepProps) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 animate-plf-fade text-left">
      <div className="overflow-hidden rounded-xl border border-zinc-200/90 bg-white shadow-2xs">
        <div className="flex items-center border-b border-zinc-100 bg-zinc-50/70 px-4 py-3 sm:px-5">
          <Logo height={22} />
        </div>

        <div className="flex flex-col gap-3 px-4 py-4 sm:px-5 sm:py-5">
          <ClaimFormDivider title="Identificación del caso" />

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <StaticField label={formHostKind === "task" ? "Código (tarea)" : "Código"} value={caseCode} mono />
            <Controller
              name="claimDate"
              control={control}
              render={({ field }) => (
                <DateField
                  label="Fecha de la reclamación"
                  required
                  maxDate={today()}
                  value={field.value}
                  onChange={field.onChange}
                  name={field.name}
                  state={stateOf("claimDate")}
                  error={errors.claimDate?.message}
                />
              )}
            />
          </div>

          <ClaimFormDivider title="I. Información general" />

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <StaticField label="Empresa" value={clientName} />
            <TextField
              size="sm"
              label="País"
              placeholder="Opcional"
              state={stateOf("country")}
              error={errors.country?.message}
              {...register("country")}
            />
            <TextField
              size="sm"
              label="Contacto"
              placeholder="Nombre de la persona de contacto"
              state={stateOf("contactName")}
              error={errors.contactName?.message}
              {...register("contactName")}
            />
            <Controller
              name="contactPhone"
              control={control}
              render={({ field }) => (
                <TextField
                  size="sm"
                  type="tel"
                  label="Teléfonos"
                  placeholder="Opcional"
                  name={field.name}
                  value={field.value}
                  onChange={(e) => field.onChange(formatPhoneNumber(e.target.value))}
                  onBlur={field.onBlur}
                  state={stateOf("contactPhone")}
                  error={errors.contactPhone?.message}
                />
              )}
            />
          </div>
        </div>
      </div>

      <p className="text-center text-[11.5px] leading-relaxed text-faint">
        Contacto y teléfono se sugieren desde el ticket y la ficha del cliente; puedes corregirlos antes de guardar.
      </p>
    </div>
  );
}
