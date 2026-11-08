import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { LookupField, TextField, type FieldState } from "../../../components/ui/Field";
import { FormDivider } from "../../../components/ui/FormDivider";
import { formatPhoneNumber } from "../../../lib/format";
import { resolveStaffLabel, searchSalesRepStaff } from "../../../lib/lookups";
import type { ClientFormValues } from "./clientFormModel";

interface ClientContactSectionProps {
  control: Control<ClientFormValues>;
  register: UseFormRegister<ClientFormValues>;
  errors: FieldErrors<ClientFormValues>;
  stateOf: (field: keyof ClientFormValues) => FieldState;
}

/** Vendedor asignado y los datos de contacto; el teléfono se formatea mientras se escribe. */
export function ClientContactSection({ control, register, errors, stateOf }: ClientContactSectionProps) {
  return (
    <>
      <FormDivider title="Comercial" />

      <div className="grid grid-cols-1 gap-2.5">
        <Controller
          name="salesRepStaffId"
          control={control}
          render={({ field }) => (
            <LookupField
              size="sm"
              label="Vendedor asignado"
              name={field.name}
              value={field.value}
              onChange={(value) => field.onChange(value)}
              onBlur={field.onBlur}
              placeholder="Sin vendedor asignado"
              searchPlaceholder="Buscar vendedor…"
              clearLabel="Sin vendedor asignado"
              search={searchSalesRepStaff}
              resolveSelectedLabel={resolveStaffLabel}
              state={stateOf("salesRepStaffId")}
              error={errors.salesRepStaffId?.message}
            />
          )}
        />
      </div>

      <FormDivider title="Contacto" />

      <TextField
        size="sm"
        label="Persona de contacto"
        placeholder="Nombre de quien atiende pedidos o reclamos"
        state={stateOf("contactPersonName")}
        error={errors.contactPersonName?.message}
        {...register("contactPersonName")}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Controller
          name="phone"
          control={control}
          render={({ field }) => (
            <TextField
              size="sm"
              type="tel"
              label="Teléfono"
              placeholder="Ej. 809-555-0123"
              name={field.name}
              value={field.value}
              onChange={(e) => field.onChange(formatPhoneNumber(e.target.value))}
              onBlur={field.onBlur}
              state={stateOf("phone")}
              error={errors.phone?.message}
            />
          )}
        />
        <TextField
          size="sm"
          label="Correo electrónico"
          type="email"
          placeholder="contacto@empresa.com"
          state={stateOf("email")}
          error={errors.email?.message}
          {...register("email")}
        />
      </div>

      <TextField
        size="sm"
        label="Dirección física"
        placeholder="Calle, número, sector o parque industrial"
        state={stateOf("address")}
        error={errors.address?.message}
        {...register("address")}
      />
    </>
  );
}
