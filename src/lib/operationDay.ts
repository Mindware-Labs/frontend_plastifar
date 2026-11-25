// Día de la operación según la región que se está viendo (RD UTC−4, Guatemala UTC−6).
// Vive fuera de React: lo leen reglas puras (vencimientos, validaciones de fecha).
import type { CurrentRegion } from "../types/regions";
import { queryClient } from "./queryClient";
import { getViewRegion } from "./regionView";

/** Zona por defecto mientras la región no ha cargado: la del servidor (`RegionSettings.DefaultTimeZone`). */
export const DEFAULT_TIME_ZONE = "America/Santo_Domingo";

/**
 * Zona de la región activa, tomada de la caché de `useCurrentRegion`
 * (clave `["regions", "current", staffId, view]`). Sin dato todavía, RD.
 */
export function operationTimeZone(): string {
  const view = getViewRegion();
  const cached = queryClient.getQueriesData<CurrentRegion>({ queryKey: ["regions", "current"] });
  const match = cached.find(([key, data]) => data && (key[3] ?? null) === view)?.[1];
  return match?.timeZone || DEFAULT_TIME_ZONE;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(zone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(zone);
  if (!formatter) {
    try {
      formatter = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });
    } catch {
      // Zona desconocida para el navegador: se cae a la de RD, como el servidor.
      formatter = new Intl.DateTimeFormat("en-CA", { timeZone: DEFAULT_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
    }
    formatters.set(zone, formatter);
  }
  return formatter;
}

/** Hoy (`YYYY-MM-DD`) en la zona de la región activa. Espejo de `RegionSettings.TodayAsync` en el servidor. */
export function operationToday(now: Date = new Date()): string {
  const parts = formatterFor(operationTimeZone()).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}
