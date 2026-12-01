import type { HcaFormValues } from "./hcaSchema";

export type HcaStep = 1 | 2 | 3 | 4;

export const HCA_STEP_LABELS: Record<HcaStep, { title: string; hint: string }> = {
  1: { title: "Identificación", hint: "Código, fechas y responsables" },
  2: { title: "Hecho y causas", hint: "Descripción del hallazgo" },
  3: { title: "Plan de acción", hint: "Qué, quién y cuándo" },
  4: { title: "Participantes", hint: "Elaboró, otros participantes y comentarios" },
};

/** Campos que valida cada paso al intentar avanzar (el 4 valida todo el formulario). */
export const STEP_FIELDS: Record<1 | 2 | 3, (keyof HcaFormValues)[]> = {
  1: ["detectedAt", "responsibleMode", "responsibleStaffId", "responsibleManualName"],
  2: ["description", "causes"],
  3: ["planItems"],
};

/** Aviso cuando un paso no deja avanzar. */
export const STEP_INCOMPLETE: Record<1 | 2 | 3, { action: string; title: string; detail: string }> = {
  1: { action: "hca-paso-1", title: "Datos incompletos", detail: "Indica la fecha del hecho y el responsable de la hoja." },
  2: { action: "hca-paso-2", title: "Hecho o causas incompletos", detail: "Revisa la descripción del hecho y las causas." },
  3: {
    action: "hca-paso-3",
    title: "Plan de acción incompleto",
    detail: "Cada fila iniciada debe tener acción, responsable y fecha.",
  },
};

/** Paso donde vive un campo de la lista de pendientes, para llevar ahí el foco. */
export function stepForField(fieldId: string): HcaStep {
  if (fieldId === "detectedAt" || fieldId === "responsibleStaffId" || fieldId === "responsibleManualName") return 1;
  if (fieldId === "description" || fieldId === "causes" || fieldId.startsWith("causes.")) return 2;
  if (fieldId === "planItems" || fieldId.startsWith("planItems.")) return 3;
  return 4;
}

/** El plan de acción (paso 3) es una tabla: ocupa casi todo el ancho; el resto, una columna cómoda. */
export function hcaModalMaxWidth(step: HcaStep): string {
  if (step === 2) return "max-w-4xl";
  if (step === 3) return "w-full max-w-[min(96vw,96rem)]";
  return "max-w-3xl";
}
