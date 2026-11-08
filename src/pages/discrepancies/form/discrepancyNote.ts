import { today } from "../../../lib/quality.ts";

const DATE_PREFIX = /^(?:\[Fecha:\s*(\d{4}-\d{2}-\d{2})\]|Fecha:\s*(\d{4}-\d{2}-\d{2}))\s*\n?/i;

/** Separa la fecha de investigación guardada como prefijo `[Fecha: …]` del cuerpo de la nota; sin prefijo, hoy. */
export function parseNote(rawNote: string | null | undefined): { date: string; note: string } {
  if (!rawNote) return { date: today(), note: "" };
  const match = rawNote.match(DATE_PREFIX);
  if (!match) return { date: today(), note: rawNote };
  return { date: match[1] || match[2], note: rawNote.slice(match[0].length).trim() };
}

/** Nota que se guarda: la fecha como prefijo y, si hay, el texto de la persona debajo. */
export function composeNote(date: string, userNote: string): string {
  const clean = userNote.trim();
  if (!date) return clean;
  return `[Fecha: ${date}]${clean ? `\n${clean}` : ""}`;
}
