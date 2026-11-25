// Nombre de archivo de las exportaciones de listados, con la fecha del día.

/**
 * `${prefix}_yyyyMMdd` con la fecha local de quien exporta. `toISOString()`
 * daría la fecha UTC: después de las 8 p. m. en RD el archivo saldría con la
 * fecha de mañana.
 */
export function datedFilenameStem(prefix: string): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${prefix}_${year}${month}${day}`;
}
