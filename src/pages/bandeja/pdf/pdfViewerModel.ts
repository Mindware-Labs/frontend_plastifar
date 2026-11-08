export const MIN_SCALE = 0.25;
export const MAX_SCALE = 4;
/** Cada clic en acercar o alejar multiplica o divide la escala por este factor. */
export const ZOOM_STEP = 1.2;

/** Aire alrededor del papel al calcular el ajuste, el mismo relleno que lleva la pila de páginas. */
const SIDE_MARGIN = 16;
const STACK_MARGIN = 40;

export interface Size {
  width: number;
  height: number;
}

export function clampScale(value: number): number {
  return Math.min(Math.max(value, MIN_SCALE), MAX_SCALE);
}

/** La primera página entra entera: manda el lado que primero se queda sin sitio; 0 mientras no se conoce. */
export function fitScale(page: Size, viewer: Size): number {
  if (page.width <= 0) return 0;
  return Math.min((viewer.width - SIDE_MARGIN) / page.width, (viewer.height - STACK_MARGIN) / page.height);
}

/** Porcentaje escrito a mano como escala; null si no es un número positivo. */
export function parseZoomPercent(draft: string | null): number | null {
  const typed = Number(draft);
  return Number.isFinite(typed) && typed > 0 ? typed / 100 : null;
}

/** Siguiente coincidencia en la dirección pedida, dando la vuelta en los extremos. */
export function cycleIndex(index: number, direction: number, total: number): number {
  return (index + direction + total) % total;
}

/** «2/5» con coincidencias, «0» sin ninguna. */
export function matchCounter(index: number, total: number): string {
  return total === 0 ? "0" : `${index + 1}/${total}`;
}
