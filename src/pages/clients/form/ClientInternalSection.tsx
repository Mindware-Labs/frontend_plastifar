import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { CheckboxField, TextAreaField } from "../../../components/ui/Field";
import { FormDivider } from "../../../components/ui/FormDivider";
import type { ClientFormValues } from "./clientFormModel";

interface ClientInternalSectionProps {
  register: UseFormRegister<ClientFormValues>;
  errors: FieldErrors<ClientFormValues>;
  notesLength: number;
  /** El estado activo solo se cambia al editar. */
  isEdit: boolean;
}

/** Notas internas con su contador (rojo desde 900 de 1000) y, al editar, si el cliente sigue activo. */
export function ClientInternalSection({ register, errors, notesLength, isEdit }: ClientInternalSectionProps) {
  return (
    <>
      <FormDivider title="Uso interno" />

      <TextAreaField
        id="client-notes"
        label="Notas internas"
        rows={2}
        className="text-[12.5px] py-1.5"
        placeholder="Observaciones de entrega, horarios de recepción, particularidades…"
        hint={
          <span className="flex items-center justify-between text-[11px] text-faint">
            <span>Instrucciones operativas internas</span>
            <span className={`tabular-nums ${notesLength > 900 ? "text-brand-red font-medium" : ""}`}>
              {notesLength} / 1000
            </span>
          </span>
        }
        error={errors.notes?.message}
        {...register("notes")}
      />

      {isEdit && (
        <CheckboxField
          label="Cliente activo"
          description="Si se desmarca, no se le pueden abrir nuevos tickets ni pedidos."
          {...register("isActive")}
        />
      )}
    </>
  );
}
