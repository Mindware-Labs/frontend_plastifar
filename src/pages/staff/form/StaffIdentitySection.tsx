import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { TextField, type FieldState } from "../../../components/ui/Field";
import { FormDivider } from "../../../components/ui/FormDivider";
import type { StaffFormValues } from "./staffFormModel";

interface StaffIdentitySectionProps {
  register: UseFormRegister<StaffFormValues>;
  errors: FieldErrors<StaffFormValues>;
  stateOf: (field: keyof StaffFormValues) => FieldState;
  isEdit: boolean;
}

/** Nombre, apellido y el correo con el que entra (o al que llega la activación). */
export function StaffIdentitySection({ register, errors, stateOf, isEdit }: StaffIdentitySectionProps) {
  return (
    <>
      <FormDivider title="Identificación" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <TextField
          id="firstName"
          size="sm"
          label="Nombre"
          placeholder="Juan"
          autoComplete="given-name"
          required
          state={stateOf("firstName")}
          error={errors.firstName?.message}
          {...register("firstName")}
        />
        <TextField
          id="lastName"
          size="sm"
          label="Apellido"
          placeholder="Pérez"
          autoComplete="family-name"
          required
          state={stateOf("lastName")}
          error={errors.lastName?.message}
          {...register("lastName")}
        />
      </div>

      <FormDivider title="Cuenta y acceso" />

      <TextField
        id="email"
        size="sm"
        label="Correo corporativo"
        type="email"
        inputMode="email"
        placeholder="correo@plastifar.com"
        autoComplete="off"
        required
        state={stateOf("email")}
        error={errors.email?.message}
        hint={isEdit ? "Dirección con la que inicia sesión." : "A esta dirección llegará el enlace de activación."}
        {...register("email")}
      />
    </>
  );
}
