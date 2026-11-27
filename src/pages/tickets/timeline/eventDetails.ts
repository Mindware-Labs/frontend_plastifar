import { formatDateTime } from "../../../lib/format.ts";

/** Dato de una entrada del historial; sin `before` es un valor registrado, no un cambio. */
export interface EventRow {
  label: string;
  before?: string;
  after: string;
}

export interface EventDetails {
  title: string;
  rows: EventRow[];
  notes: string[];
}

const CHANGE_LINE = /^([^«]+?): «(.*?)» → «(.*)»$/;
const VALUE_LINE = /^([^«]+?): «(.*)»$/;
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

const STATUS_NAMES: Record<string, string> = {
  EnEsperaDelCliente: "En espera del cliente",
  ReenvioDeProducto: "Reenvío de producto",
  EnProgreso: "En progreso",
};

const STATUS_PATTERN = new RegExp(`\\b(${Object.keys(STATUS_NAMES).join("|")})\\b`, "g");

/** Traduce estados internos, instantes y días ISO a lo que se lee en pantalla. */
export function readableValue(value: string): string {
  if (ISO_INSTANT.test(value)) return formatDateTime(value);
  const day = ISO_DAY.exec(value);
  if (day) return `${day[3]}/${day[2]}/${day[1]}`;
  return value.replace(STATUS_PATTERN, (name) => STATUS_NAMES[name]);
}

/** La primera línea es el título; las siguientes, datos «Etiqueta: «antes» → «después»» o texto libre. */
export function parseEventDetails(details: string | null | undefined): EventDetails {
  const [title = "", ...lines] = (details ?? "").split("\n");
  const rows: EventRow[] = [];
  const notes: string[] = [];

  for (const line of lines) {
    const change = CHANGE_LINE.exec(line);
    const value = change ? null : VALUE_LINE.exec(line);
    if (change) rows.push({ label: change[1], before: readableValue(change[2]), after: readableValue(change[3]) });
    else if (value) rows.push({ label: value[1], after: readableValue(value[2]) });
    else if (line.trim()) notes.push(line);
  }

  return { title: title.replace(STATUS_PATTERN, (name) => STATUS_NAMES[name]), rows, notes };
}
