import type { DateRange } from "../../types/reports";

/** AAAA-MM-DD a partir de los componentes locales de la fecha. */
export function localIso(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Los ultimos `days` dias contando hoy: `presetRange(30)` son 30 dias, no 31.
 *
 * Mediodia local: restar dias sobre medianoche cruza el cambio de horario.
 * `localIso` formatea desde los componentes locales y no con `toISOString()`,
 * que convierte a UTC: en Santo Domingo (UTC-4) cualquier consulta despues de
 * las 20:00 devolvia la fecha de manana.
 */
export function presetRange(days: number): DateRange {
  const to = new Date();
  to.setHours(12, 0, 0, 0);
  const from = new Date(to);
  from.setDate(from.getDate() - (days - 1));
  return { from: localIso(from), to: localIso(to) };
}

/**
 * El rango de reposo, los ultimos 30 dias, el mismo que el atajo «30 días» del
 * resumen. Lo usa el generador, que guarda sus criterios en estado y no en la
 * direccion.
 */
export function defaultRange(): DateRange {
  return presetRange(30);
}

/**
 * Tope maximo del rango, en meses. Espejo de `Reports:MaxRangeMonths` en el
 * servidor (`ReportsController.MaxRangeMonths`, 12 por defecto): la seccion 4.2
 * pide que el formulario y el endpoint digan lo mismo, y descubrir el limite
 * como un aviso rojo despues del viaje de ida y vuelta no es decirlo.
 *
 * Si Plastifar cambia la configuracion del servidor, hay que cambiar esto: el
 * valor no viaja en ninguna respuesta.
 */
export const MAX_RANGE_MONTHS = 12;

/**
 * Suma meses como `DateOnly.AddMonths` en el servidor: si el dia no existe en
 * el mes de llegada, se queda en el ultimo. `Date.setMonth` desborda al mes
 * siguiente (29 feb + 12 meses = 1 mar) y el formulario ofrecia un dia que el
 * servidor rechaza.
 */
function addMonthsClamped(iso: string, months: number): string {
  const date = new Date(`${iso}T12:00:00`);
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, lastDay));
  return localIso(date);
}

/** El ultimo dia que el servidor acepta para un «desde» dado. */
export function maxToFor(from: string): string {
  return addMonthsClamped(from, MAX_RANGE_MONTHS);
}

/** El primer dia que el servidor acepta para un «hasta» dado. */
export function minFromFor(to: string): string {
  return addMonthsClamped(to, -MAX_RANGE_MONTHS);
}
