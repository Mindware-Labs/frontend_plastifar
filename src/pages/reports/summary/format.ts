/**
 * Formato del resumen. Las cifras del servidor llegan crudas —porcentajes como
 * 78.4, horas como 32.2— y aquí se vuelven texto con la convención es-DO.
 */

const integer = new Intl.NumberFormat("es-DO", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("es-DO", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 0,
});
const oneDecimal = new Intl.NumberFormat("es-DO", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
});

export const fmtInt = (value: number) => integer.format(value);
export const fmtDec = (value: number) => decimal.format(value);

/** 78.4 → «78,4 %». Null → raya: «sin dato» no es «0 %». */
export function fmtPct(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : `${oneDecimal.format(value)} %`;
}

/** Horas legibles: bajo 48 h en horas, encima en días. */
export function fmtHours(hours: number | null | undefined): string {
  if (hours === null || hours === undefined) return "—";
  if (hours < 1) return `${integer.format(Math.round(hours * 60))} min`;
  if (hours < 48) return `${decimal.format(hours)} h`;
  return `${decimal.format(hours / 24)} d`;
}

/**
 * Variación porcentual entre dos conteos. Null cuando el anterior es demasiado
 * chico para que el porcentaje signifique algo: pasar de 2 a 9 es «+350 %», una
 * cifra cierta que dice algo falso. Con menos de 5 se muestra el absoluto.
 */
export const MIN_COMPARABLE_BASE = 5;

export function pctChange(current: number, previous: number): number | null {
  if (previous < MIN_COMPARABLE_BASE) return null;
  return ((current - previous) / previous) * 100;
}

/** Diferencia en puntos porcentuales entre dos tasas; null si falta una. */
export function ppChange(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null) return null;
  return Math.round((current - previous) * 10) / 10;
}

/** «+12,5 %», «−3 pp». El signo menos es el tipográfico, no el guion. */
export function signed(value: number, unit: "%" | "pp"): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "±";
  return `${sign}${decimal.format(Math.abs(value))} ${unit}`;
}

const dayMonth = new Intl.DateTimeFormat("es-DO", {
  day: "numeric",
  month: "short",
});
const dayMonthYear = new Intl.DateTimeFormat("es-DO", {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const monthYear = new Intl.DateTimeFormat("es-DO", {
  month: "short",
  year: "2-digit",
});
const longDate = new Intl.DateTimeFormat("es-DO", {
  day: "numeric",
  month: "long",
  year: "numeric",
});
const stamp = new Intl.DateTimeFormat("es-DO", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** Un AAAA-MM-DD como fecha local de ese día, sin correr por la zona horaria. */
export function isoDay(iso: string): Date {
  return new Date(`${iso}T00:00:00`);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((isoDay(to).getTime() - isoDay(from).getTime()) / 86_400_000) + 1;
}

/** «11 oct — 9 nov 2026». */
export function fmtRange(from: string, to: string): string {
  const a = isoDay(from);
  const b = isoDay(to);
  const left = a.getFullYear() === b.getFullYear() ? dayMonth.format(a) : dayMonthYear.format(a);
  return `${left} — ${dayMonthYear.format(b)}`;
}

export const fmtLongDate = (iso: string) => longDate.format(isoDay(iso));
export const fmtStamp = (iso: string) => stamp.format(new Date(iso));

/** Etiqueta de un corte de la tendencia según su granularidad. */
export function bucketLabel(bucket: string, granularity: "day" | "week" | "month"): string {
  const d = isoDay(bucket);
  if (granularity === "month") return monthYear.format(d).replace(".", "");
  return dayMonth.format(d).replace(".", "");
}

export function fmtAmount(total: number, currency: string): string {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: currency === "USD" ? "USD" : "DOP",
    maximumFractionDigits: 0,
  }).format(total);
}

const STATUS_TEXT: Record<string, string> = {
  EnInvestigacion: "En investigación",
  Completada: "Completada",
  Aprobada: "Aprobada",
  Devuelta: "Devuelta",
  Solicitado: "Solicitado",
  Aprobado: "Aprobado",
  Rechazado: "Rechazado",
  Retirado: "Retirado",
  Cancelado: "Cancelado",
};

export const statusText = (status: string) => STATUS_TEXT[status] ?? status;
