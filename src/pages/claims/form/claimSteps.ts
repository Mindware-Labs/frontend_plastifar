import type { ClaimFormValues } from "./claimSchema";

export type ClaimStep = 1 | 2 | 3 | 4 | 5;

export const CLAIM_STEP_LABELS: Record<ClaimStep, { title: string; hint: string }> = {
  1: { title: "Información general", hint: "Fecha, código y cliente" },
  2: { title: "Sobre la reclamación", hint: "Motivo, plantas y referencias" },
  3: { title: "Productos", hint: "Productos reclamados" },
  4: { title: "Descripción", hint: "Relato y fechas de recepción" },
  5: { title: "Calidad", hint: "Sección IV · Depto. Calidad" },
};

/** Campos que valida cada paso al intentar avanzar. */
export const CLAIM_STEP_FIELDS: Record<ClaimStep, (keyof ClaimFormValues)[]> = {
  1: ["claimDate", "country", "contactName", "contactPhone"],
  2: ["topicId", "reasonOther", "affectedAreas", "plantIds", "productionLot", "invoiceRef", "poNumber", "defectFoundDuring"],
  3: ["lines"],
  4: ["description", "comments", "unitsToReturn", "currency", "receivedAt", "firstCustomerContactAt"],
  5: [
    "qualityIntent",
    "firstResponseCorrection",
    "requiresCorrectiveAction",
    "customerSatisfied",
    "rootCauseAnalysis",
    "correctiveActions",
    "treatmentObservations",
  ],
};

const STEP2_FOCUS = new Set(["topicId", "reasonOther", "affectedAreas", "plantIds"]);
const QUALITY_PREFIXES = ["firstResponse", "requires", "customer", "rootCause", "corrective", "treatment"];

/** Paso donde vive un campo pendiente y, si es de un producto, qué línea abrir. */
export function claimFieldLocation(fieldId: string): { step: ClaimStep; lineIndex?: number } {
  if (fieldId === "claimDate") return { step: 1 };
  if (STEP2_FOCUS.has(fieldId)) return { step: 2 };
  if (fieldId === "lines" || fieldId.startsWith("lines.") || fieldId === "currency") {
    const lineMatch = /^lines\.(\d+)\./.exec(fieldId);
    return lineMatch ? { step: 3, lineIndex: Number(lineMatch[1]) } : { step: 3 };
  }
  if (fieldId === "qualityIntent" || QUALITY_PREFIXES.some((prefix) => fieldId.startsWith(prefix))) return { step: 5 };
  return { step: 4 };
}
