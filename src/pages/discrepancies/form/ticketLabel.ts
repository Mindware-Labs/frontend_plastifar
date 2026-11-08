const CODE_PREFIX = /^([A-Z0-9_-]+)\s*(?:[·–—\-:]|\s-\s)/i;
const CODE_AND_SUBJECT = /^([A-Z0-9_-]+)\s*(?:[·–—\-:]|\s-\s)\s*(.+)$/i;

/** En tareas, el código de la tarea sacado del rótulo fijo «TAR-… · título». */
export function scopeDisplayCode(formHostKind: "ticket" | "task", fixedTicketLabel: string | undefined): string | null {
  if (formHostKind !== "task" || !fixedTicketLabel) return null;
  const match = CODE_PREFIX.exec(fixedTicketLabel.trim());
  return match?.[1]?.trim() ?? fixedTicketLabel.split("·")[0]?.trim() ?? null;
}

/** Número del caso con que se autocompleta el # Reclamo de cada línea. */
export function deriveTicketNumber(
  scopeCode: string | null,
  discrepancyTicketNumber: string | undefined,
  ticketLabel: string | undefined,
): string {
  return scopeCode || discrepancyTicketNumber || (ticketLabel ? ticketLabel.split(" ")[0].trim() : "");
}

/** Separa «CÓDIGO · asunto»; si el rótulo no trae ese formato, todo es el asunto. */
export function parseTicketLabel(
  ticketLabel: string | undefined,
  derivedNumber: string,
): { code: string | null; subject: string | null } {
  if (!ticketLabel) return { code: derivedNumber || null, subject: null };
  const match = CODE_AND_SUBJECT.exec(ticketLabel.trim());
  if (match) return { code: match[1].trim(), subject: match[2].trim() };
  return { code: derivedNumber || null, subject: ticketLabel };
}

/** Primer token del rótulo (el código), para recibos y el aviso de borrador. */
export function shortTicketLabel(ticketLabel: string | undefined, fixedTicketLabel: string | undefined): string | undefined {
  return ticketLabel?.split(" ")[0] ?? fixedTicketLabel?.split(" ")[0];
}
