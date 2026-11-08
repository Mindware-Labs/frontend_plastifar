import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { CheckboxField, SelectField, type FieldState } from "../../../components/ui/Field";
import { FormDivider } from "../../../components/ui/FormDivider";
import { departmentPathOptions } from "../../../lib/departments";
import type { DepartmentResponse, RoleResponse } from "../../../types/api";
import { roleOptions, type StaffFormValues } from "./staffFormModel";

interface StaffOrganizationSectionProps {
  control: Control<StaffFormValues>;
  register: UseFormRegister<StaffFormValues>;
  errors: FieldErrors<StaffFormValues>;
  stateOf: (field: keyof StaffFormValues) => FieldState;
  departments: DepartmentResponse[];
  roles: RoleResponse[];
  loadingRoles: boolean;
  /** Nadie puede quitarse a sí mismo el perfil de administrador. */
  isSelf: boolean;
}

/** Departamento principal, rol y los perfiles de vendedor y administrador. */
export function StaffOrganizationSection({
  control,
  register,
  errors,
  stateOf,
  departments,
  roles,
  loadingRoles,
  isSelf,
}: StaffOrganizationSectionProps) {
  return (
    <>
      <FormDivider title="Organización" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <Controller
          name="primaryDepartmentId"
          control={control}
          render={({ field }) => (
            <SelectField
              id="primaryDepartmentId"
              size="sm"
              searchable
              label="Departamento principal"
              required
              name={field.name}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              placeholder="Elige un departamento…"
              options={departmentPathOptions(departments)}
              state={stateOf("primaryDepartmentId")}
              error={errors.primaryDepartmentId?.message}
            />
          )}
        />

        <Controller
          name="primaryRoleId"
          control={control}
          render={({ field }) => (
            <SelectField
              id="primaryRoleId"
              size="sm"
              searchable
              label="Rol asignado"
              required
              name={field.name}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              placeholder={loadingRoles ? "Cargando roles…" : "Elige un rol…"}
              options={roleOptions(roles, field.value)}
              state={stateOf("primaryRoleId")}
              error={errors.primaryRoleId?.message}
            />
          )}
        />
      </div>

      <div className="pt-0.5 flex flex-col gap-2">
        <CheckboxField
          label="Es vendedor"
          description="Aparece en selectores de vendedor y puede tener clientes en cartera."
          {...register("isSalesRep")}
        />
        <CheckboxField
          label="Perfil de administrador"
          description="Concede acceso total e irrestricto a todos los departamentos, módulos y configuraciones del panel."
          disabled={isSelf}
          {...register("isAdmin")}
        />
      </div>
    </>
  );
}
