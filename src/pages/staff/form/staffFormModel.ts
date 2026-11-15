import { z } from "zod";
import { buildValidationItems, type ValidationItem } from "../../../lib/validationItems.ts";
import type { RoleResponse, StaffResponse } from "../../../types/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
const EMAIL_CONFLICT_PREFIXES = ["Ya existe un staff con ese correo", "Ese correo no está disponible"];

export const staffFormSchema = z.object({
  firstName: z.string().trim().min(2, "Al menos 2 caracteres").max(60, "Máximo 60 caracteres"),
  lastName: z.string().trim().min(2, "Al menos 2 caracteres").max(60, "Máximo 60 caracteres"),
  email: z
    .string()
    .trim()
    .min(1, "El correo es obligatorio")
    .email("Formato de correo inválido, revisa el @ y el dominio")
    .max(120, "Máximo 120 caracteres"),
  primaryDepartmentId: z.string().min(1, "Elige el departamento al que pertenece"),
  primaryRoleId: z.string().min(1, "Elige el rol para el colaborador"),
  isAdmin: z.boolean(),
  isActive: z.boolean(),
  isSalesRep: z.boolean(),
});

export type StaffFormValues = z.infer<typeof staffFormSchema>;

/** En alta todo vacío, activo y sin perfiles; en edición, lo que ya tiene el colaborador. */
export function staffFormDefaults(staff?: StaffResponse): StaffFormValues {
  return {
    firstName: staff?.firstName ?? "",
    lastName: staff?.lastName ?? "",
    email: staff?.email ?? "",
    primaryDepartmentId: staff ? String(staff.primaryDepartmentId) : "",
    primaryRoleId: staff?.primaryRoleId ? String(staff.primaryRoleId) : "",
    isAdmin: staff?.isAdmin ?? false,
    isActive: staff?.isActive ?? true,
    isSalesRep: staff?.isSalesRep ?? false,
  };
}

type RequiredFields = Pick<StaffFormValues, "firstName" | "lastName" | "email" | "primaryDepartmentId" | "primaryRoleId">;

/** Lo que falta para guardar, en el orden del formulario. */
export function staffFormMissingItems({ firstName, lastName, email, primaryDepartmentId, primaryRoleId }: RequiredFields): ValidationItem[] {
  return buildValidationItems([
    { id: "firstName", label: "Falta el nombre (mínimo 2 caracteres)", short: "el nombre", valid: firstName.trim().length >= 2 },
    { id: "lastName", label: "Falta el apellido (mínimo 2 caracteres)", short: "el apellido", valid: lastName.trim().length >= 2 },
    {
      id: "email",
      label: "Falta un correo corporativo válido",
      short: "el correo",
      valid: email.trim().length > 0 && EMAIL_REGEX.test(email.trim()),
    },
    {
      id: "primaryDepartmentId",
      label: "Falta seleccionar el departamento principal",
      short: "el departamento",
      valid: primaryDepartmentId.trim().length > 0,
    },
    { id: "primaryRoleId", label: "Falta seleccionar el rol asignado", short: "el rol", valid: primaryRoleId.trim().length > 0 },
  ]);
}

/** Campo al que pertenece un conflicto 409 del servidor, o null si no es de un campo. */
export function conflictField(message: string): "email" | null {
  if (EMAIL_CONFLICT_PREFIXES.some((prefix) => message.startsWith(prefix))) return "email";
  return null;
}

/** Quien pasa a ser vendedor (alta, o edición de alguien que no lo era) elige primero un cliente para su cartera. */
export function needsSalesRepClient(values: Pick<StaffFormValues, "isSalesRep">, staff?: StaffResponse): boolean {
  return values.isSalesRep && (!staff || !staff.isSalesRep);
}

/** Roles que se ofrecen: los activos y el que ya tiene asignado, aunque esté inactivo. */
export function roleOptions(roles: RoleResponse[], currentRoleId: string) {
  return roles
    .filter((r) => r.isActive || String(r.id) === currentRoleId)
    .map((r) => ({ value: String(r.id), label: r.isActive ? r.name : `${r.name} (inactivo)` }));
}

/** Datos comunes al alta y la edición; la edición suma estado y usuario heredado. */
export function staffPayload(values: StaffFormValues, assignClientId?: number) {
  return {
    firstName: values.firstName,
    lastName: values.lastName,
    email: values.email,
    primaryDepartmentId: Number(values.primaryDepartmentId),
    primaryRoleId: Number(values.primaryRoleId),
    isAdmin: values.isAdmin,
    isSalesRep: values.isSalesRep,
    assignClientId: assignClientId ?? null,
  };
}
