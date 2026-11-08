import type { LoadDiscrepancy, SecurityCheckInput, SecurityCheckResult } from "../../../types/discrepancies";

export type CheckChoice = "Positivo" | "Negativo" | "";
export type SecurityChecks = Record<number, CheckChoice>;

/** El punto 9 (aviso a Seguridad y Logística) solo aplica si alguno del 1 al 8 es positivo. */
export const NOTIFICATION_ITEM = 9;
const FINDING_ITEMS = [1, 2, 3, 4, 5, 6, 7, 8];

/** Lista oficial de los 9 puntos de seguridad de PF-FOR-291. */
export const SECURITY_ITEMS = [
  { itemNumber: 1, text: "No se pudo evidenciar video de vigilancia de la carga al momento de la investigación" },
  {
    itemNumber: 2,
    text: "El despachador no realizó la inspección previa del contenedor vacío antes de iniciar la carga de materiales.",
  },
  {
    itemNumber: 3,
    text: "El despachador no utiliza las herramientas de inspección (martillo de goma, formato de inspección).",
  },
  {
    itemNumber: 4,
    text: "No hay suficiente iluminación al momento de realizar la inspección del contenedor y no se utilizó linterna en caso de falta de iluminación.",
  },
  { itemNumber: 5, text: "La carga es introducida al contenedor antes de realizar la inspección de seguridad." },
  {
    itemNumber: 6,
    text: "¿Durante el proceso de carga se pudo evidenciar la manipulación de empaques para introducir materiales sospechosos dentro del empaque?",
  },
  {
    itemNumber: 7,
    text: "¿Durante el proceso de carga se pudo evidenciar la presencia de personal ajeno a la carga o no autorizado?",
  },
  {
    itemNumber: 8,
    text: "¿Alguna de las personas que trabajaron en la carga del contenedor no salió del contenedor al finalizar la carga? (Contrabando de personas)",
  },
  {
    itemNumber: 9,
    text: "Si alguna de las preguntas anteriores fue positiva, ¿se notificó el evento a las Gerencias de Seguridad y Logística?",
  },
];

export function emptyChecks(): SecurityChecks {
  return { 1: "", 2: "", 3: "", 4: "", 5: "", 6: "", 7: "", 8: "", 9: "" };
}

export function allNegativeChecks(): SecurityChecks {
  return { ...Object.fromEntries(FINDING_ITEMS.map((n) => [n, "Negativo" as const])), [NOTIFICATION_ITEM]: "" };
}

export function initialChecks(existing: LoadDiscrepancy["checks"] | undefined): SecurityChecks {
  if (!existing || existing.length === 0) return emptyChecks();
  return Object.fromEntries(existing.map((c) => [c.itemNumber, (c.result as CheckChoice) ?? ""]));
}

export function hasPositiveFinding(checks: SecurityChecks): boolean {
  return Object.entries(checks).some(([n, val]) => Number(n) !== NOTIFICATION_ITEM && val === "Positivo");
}

/** Marca o desmarca la elección; si ya no queda ningún hallazgo, el punto 9 se limpia. */
export function applyCheckChoice(checks: SecurityChecks, itemNumber: number, choice: "Positivo" | "Negativo"): SecurityChecks {
  const updated: SecurityChecks = { ...checks, [itemNumber]: checks[itemNumber] === choice ? "" : choice };
  if (!hasPositiveFinding(updated)) updated[NOTIFICATION_ITEM] = "";
  return updated;
}

/** Puntos del 1 al 8 todavía sin evaluar. */
export function unansweredFindingItems(checks: SecurityChecks): number[] {
  return FINDING_ITEMS.filter((n) => !checks[n]);
}

export function toSecurityCheckPayload(checks: SecurityChecks): SecurityCheckInput[] {
  return Object.entries(checks).map(([n, val]) => ({
    itemNumber: Number(n),
    result: val === "" ? null : (val as SecurityCheckResult),
  }));
}
