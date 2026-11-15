import { z } from "zod";
import { formatPhoneNumber } from "../../../lib/format.ts";
import type { FieldRule } from "../../../lib/serverFieldErrors";
import { buildValidationItems, type ValidationItem } from "../../../lib/validationItems.ts";
import type { Client, ClientType, DuplicateSignal, SaveClientRequest } from "../../../types/clients";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
const PHONE_CHARS_REGEX = /^[0-9+\s\-().extx]+$/i;

/** El código no lo escribe nadie: el servidor lo asigna en secuencia al crear. */
export const clientFormSchema = z.object({
  name: z.string().trim().min(2, "Al menos 2 caracteres").max(160, "Máximo 160 caracteres"),
  taxId: z.string().trim().max(20, "Máximo 20 caracteres"),
  type: z.string().min(1, "Elige el tipo de cliente"),
  salesRepStaffId: z.string(),
  contactPersonName: z.string().trim().max(120, "Máximo 120 caracteres"),
  phone: z
    .string()
    .trim()
    .max(30, "Máximo 30 caracteres")
    .refine((val) => {
      if (!val) return true;
      if (!PHONE_CHARS_REGEX.test(val)) return false;
      const digits = val.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 15;
    }, "Teléfono inválido (mín. 10 dígitos)"),
  email: z
    .string()
    .trim()
    .max(120, "Máximo 120 caracteres")
    .refine((val) => !val || EMAIL_REGEX.test(val), "Correo electrónico inválido"),
  address: z.string().trim().max(200, "Máximo 200 caracteres"),
  notes: z.string().trim().max(1000, "Máximo 1000 caracteres"),
  isActive: z.boolean(),
});

export type ClientFormValues = z.infer<typeof clientFormSchema>;

/** Palabras del mensaje del servidor que indican a qué campo pertenece el error. */
export const CLIENT_FIELD_RULES: FieldRule<keyof ClientFormValues>[] = [
  { field: "taxId", matches: ["rnc", "registro nacional", "nit"] },
  { field: "salesRepStaffId", matches: ["vendedor"] },
  { field: "email", matches: ["correo"] },
  { field: "phone", matches: ["telefono", "teléfono"] },
  { field: "address", matches: ["direccion", "dirección"] },
  { field: "notes", matches: ["nota", "observacion", "observación"] },
  { field: "type", matches: ["tipo"] },
  { field: "name", matches: ["nombre"] },
];

const SIGNAL_LABELS: Record<DuplicateSignal, string> = {
  TaxId: "mismo RNC",
  Email: "mismo correo",
  Name: "mismo nombre",
  Phone: "mismo teléfono",
};

/** En alta, detallista y activo; en edición, lo que ya tiene la ficha con el teléfono formateado. */
export function clientFormDefaults(client?: Client): ClientFormValues {
  return {
    name: client?.name ?? "",
    taxId: client?.taxId ?? "",
    type: client?.type ?? "Detallista",
    salesRepStaffId: client?.salesRepStaffId ? String(client.salesRepStaffId) : "",
    contactPersonName: client?.contactPersonName ?? "",
    phone: client?.phone ? formatPhoneNumber(client.phone) : "",
    email: client?.email ?? "",
    address: client?.address ?? "",
    notes: client?.notes ?? "",
    isActive: client?.isActive ?? true,
  };
}

export function clientFormMissingItems(name: string, type: string): ValidationItem[] {
  return buildValidationItems([
    { id: "name", label: "Falta el nombre del cliente", short: "el nombre", valid: name.trim().length >= 2 },
    { id: "type", label: "Falta el tipo de cliente", short: "el tipo", valid: type.trim().length > 0 },
  ]);
}

/** Solo se pregunta al servidor cuando hay algo con lo que comparar de verdad. */
export function similarQueryKey(name: string, taxId: string, email: string, phone: string): string | null {
  const meaningful =
    name.trim().length >= 4 ||
    taxId.replace(/\D/g, "").length >= 9 ||
    email.includes("@") ||
    phone.replace(/\D/g, "").length >= 10;
  return meaningful ? JSON.stringify([name.trim(), taxId.trim(), email.trim(), phone.trim()]) : null;
}

/** «mismo RNC, mismo correo»: en qué se parece la otra ficha. */
export function similarSignalsLabel(signals: DuplicateSignal[]): string {
  return signals.map((s) => SIGNAL_LABELS[s]).join(", ");
}

const orNull = (value: string) => (value.trim() === "" ? null : value.trim());

/** Lo vacío viaja como null; el código solo se manda al editar. */
export function toSaveClientRequest(values: ClientFormValues, client?: Client): SaveClientRequest {
  return {
    code: client ? client.code : undefined,
    name: values.name.trim(),
    taxId: orNull(values.taxId),
    type: values.type as ClientType,
    salesRepStaffId: values.salesRepStaffId === "" ? null : Number(values.salesRepStaffId),
    contactPersonName: orNull(values.contactPersonName),
    phone: orNull(values.phone),
    email: orNull(values.email),
    address: orNull(values.address),
    notes: orNull(values.notes),
    isActive: values.isActive,
  };
}
