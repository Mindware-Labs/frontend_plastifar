import type { WithdrawalLineDraft, WithdrawalLineFieldErrors } from "../WithdrawalLinesSpreadsheet";
import { lineFieldErrors } from "./withdrawalLines.ts";

export interface WithdrawalFormErrors {
  ticketId?: string;
  requestDate?: string;
  reason?: string;
  errorOrigin?: string;
  currency?: string;
  lines?: string;
  byLine: Record<number, WithdrawalLineFieldErrors>;
}

export interface WithdrawalRequestFields {
  /** Ticket fijo o elegido en el buscador. */
  hasTicket: boolean;
  requestDate: string;
  reason: string;
  currency: string;
}

type RequestErrors = Pick<WithdrawalFormErrors, "ticketId" | "requestDate" | "reason" | "currency">;

function requestErrors(fields: WithdrawalRequestFields, todayIso: string): RequestErrors {
  const errors: RequestErrors = {};
  if (!fields.hasTicket) errors.ticketId = "Selecciona el ticket al que pertenece la solicitud.";
  if (!fields.requestDate) errors.requestDate = "Indica la fecha de la solicitud.";
  else if (fields.requestDate > todayIso) errors.requestDate = "La fecha de la solicitud no puede ser futura.";
  if (!fields.reason) errors.reason = "Elige el motivo del retiro.";
  if (!fields.currency) errors.currency = "Selecciona la moneda.";
  return errors;
}

function linesErrors(lines: readonly WithdrawalLineDraft[]): Pick<WithdrawalFormErrors, "lines" | "byLine"> {
  const result: Pick<WithdrawalFormErrors, "lines" | "byLine"> = { byLine: {} };
  if (lines.length === 0) result.lines = "Debes incluir al menos un renglón de producto.";
  for (const line of lines) {
    const bucket = lineFieldErrors(line);
    if (Object.keys(bucket).length > 0) result.byLine[line.key] = bucket;
  }
  return result;
}

/** Primer renglón con errores, para resaltarlo y llevarlo a la vista. */
export function firstErrorLineKey(
  lines: readonly WithdrawalLineDraft[],
  byLine: WithdrawalFormErrors["byLine"],
): number | null {
  return lines.find((line) => byLine[line.key])?.key ?? null;
}

/** Paso 1: rehace los errores de la solicitud y conserva los de los renglones. */
export function validateRequestStep(previous: WithdrawalFormErrors, fields: WithdrawalRequestFields, todayIso: string) {
  const next: WithdrawalFormErrors = { ...previous, byLine: { ...previous.byLine } };
  delete next.ticketId;
  delete next.requestDate;
  delete next.reason;
  delete next.errorOrigin;
  delete next.currency;
  Object.assign(next, requestErrors(fields, todayIso));
  const ok = !next.ticketId && !next.requestDate && !next.reason && !next.currency;
  return { errors: next, ok };
}

/** Paso 2: rehace los errores de los renglones y conserva los de la solicitud. */
export function validateLinesStep(previous: WithdrawalFormErrors, lines: readonly WithdrawalLineDraft[]) {
  const next: WithdrawalFormErrors = { ...previous, byLine: { ...previous.byLine } };
  delete next.lines;
  Object.assign(next, linesErrors(lines));
  const badLineKey = Object.keys(next.byLine).length > 0 ? firstErrorLineKey(lines, next.byLine) : null;
  const ok = Object.keys(next.byLine).length === 0 && !next.lines;
  return { errors: next, ok, badLineKey };
}

/** Todo el formulario de cero; `firstErrorStep` es el primer paso con algo pendiente. */
export function validateWithdrawal(
  fields: WithdrawalRequestFields,
  lines: readonly WithdrawalLineDraft[],
  todayIso: string,
): { errors: WithdrawalFormErrors; firstErrorStep: 1 | 2 | null } {
  const errors: WithdrawalFormErrors = { ...requestErrors(fields, todayIso), ...linesErrors(lines) };
  const step1HasError = Boolean(errors.ticketId || errors.requestDate || errors.reason || errors.currency);
  const step2HasError = Boolean(errors.lines || Object.keys(errors.byLine).length > 0);
  return { errors, firstErrorStep: step1HasError ? 1 : step2HasError ? 2 : null };
}
