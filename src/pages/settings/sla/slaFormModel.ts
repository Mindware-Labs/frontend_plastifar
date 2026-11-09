import { z } from "zod";
import { buildValidationItems } from "../../../lib/validationItems.ts";
import type { DeadlineResult, SlaTimeUnit } from "../../../lib/sla";
import type { SlaPolicy, SlaPolicyType, Weekday } from "../../../types/settings";

export const slaFormSchema = z
  .object({
    name: z.string().trim().min(2, "Al menos 2 caracteres").max(80, "Máximo 80 caracteres"),
    type: z.enum(["Ticket", "Tarea"]),
    priority: z.string().min(1, "Elige la prioridad"),
    resolutionQty: z
      .string()
      .trim()
      .min(1, "Indica el plazo de resolución")
      .regex(/^\d+$/, "Solo números enteros")
      .refine((value) => Number(value) > 0, "Mayor que cero"),
    resolutionUnit: z.enum(["minutos", "horas", "dias", "semanas", "meses"]),
    businessHoursOnly: z.boolean(),
    workdayStart: z.string().min(1, "Indica la hora de apertura"),
    workdayEnd: z.string().min(1, "Indica la hora de cierre"),
    workDays: z.array(z.string()),
    isDefault: z.boolean(),
    isActive: z.boolean(),
  })
  .refine((values) => !values.businessHoursOnly || values.workdayEnd > values.workdayStart, {
    path: ["workdayEnd"],
    message: "El cierre tiene que ser posterior a la apertura",
  })
  .refine((values) => !values.businessHoursOnly || values.workDays.length > 0, {
    path: ["workDays"],
    message: "Marca al menos un día laborable",
  });

export type SlaFormValues = z.infer<typeof slaFormSchema>;

export const slaTimeFormat = new Intl.DateTimeFormat("es-DO", {
  weekday: "short",
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function slaFormDefaults(
  policy: SlaPolicy | undefined,
  initialResDuration: { value: number | string; unit: SlaTimeUnit },
): SlaFormValues {
  return {
    name: policy?.name ?? "",
    type: (policy?.type ?? "Ticket") as SlaPolicyType,
    priority: policy?.priority ?? "Normal",
    resolutionQty: initialResDuration.value === "" ? "" : String(initialResDuration.value),
    resolutionUnit: initialResDuration.unit,
    businessHoursOnly: policy?.businessHoursOnly ?? true,
    workdayStart: policy?.workdayStart ?? "08:00",
    workdayEnd: policy?.workdayEnd ?? "17:00",
    workDays: policy?.workDays ?? ["L", "M", "X", "J", "V"],
    isDefault: policy?.isDefault ?? false,
    isActive: policy?.isActive ?? true,
  };
}

interface SlaMissingInput {
  policyName: string;
  selectedPriority: string;
  resolutionQty: string;
  businessHoursOnly: boolean;
  workdayStart: string;
  workdayEnd: string;
  workDays: string[] | undefined;
}

export function slaFormMissingItems({
  policyName,
  selectedPriority,
  resolutionQty,
  businessHoursOnly,
  workdayStart,
  workdayEnd,
  workDays,
}: SlaMissingInput) {
  const qty = Number(resolutionQty);
  const qtyValid = resolutionQty.trim().length > 0 && Number.isFinite(qty) && qty > 0;
  const hoursValid =
    !businessHoursOnly ||
    (workdayEnd > workdayStart && (workDays?.length ?? 0) > 0);
  return buildValidationItems([
    {
      id: "name",
      label: "Falta el nombre de la política",
      short: "el nombre",
      valid: policyName.trim().length >= 2,
    },
    {
      id: "priority",
      label: "Falta elegir la prioridad",
      short: "la prioridad",
      valid: Boolean(selectedPriority),
    },
    {
      id: "resolutionQty",
      label: "Falta el plazo de resolución",
      short: "el plazo de resolución",
      valid: qtyValid,
    },
    {
      id: "workdayStart",
      label: "Revisa la jornada laboral (apertura, cierre o días)",
      short: "la jornada laboral",
      valid: hoursValid,
    },
  ]);
}

export function toSaveSlaRequest(form: SlaFormValues, resolutionMinutes: number) {
  return {
    name: form.name.trim(),
    type: form.type,
    priority: form.priority as SlaPolicy["priority"],
    firstResponseMinutes: resolutionMinutes,
    resolutionMinutes,
    businessHoursOnly: form.businessHoursOnly,
    workdayStart: form.workdayStart,
    workdayEnd: form.workdayEnd,
    workDays: form.workDays as Weekday[],
    isDefault: form.isDefault,
    isActive: form.isActive,
  };
}

export function skippedPhrase(leg: DeadlineResult): string {
  return [
    leg.skippedNonWorkdays > 0 &&
      `${leg.skippedNonWorkdays} ${
        leg.skippedNonWorkdays === 1 ? "día no laborable" : "días no laborables"
      }`,
    leg.skippedHolidays > 0 &&
      `${leg.skippedHolidays} ${leg.skippedHolidays === 1 ? "feriado" : "feriados"}`,
  ]
    .filter(Boolean)
    .join(" y ");
}
