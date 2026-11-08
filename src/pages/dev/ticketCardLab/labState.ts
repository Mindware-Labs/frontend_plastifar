import { useEffect, useState } from "react";

export interface CardSize {
  width: number;
  height: number;
}

/** Estado que sobrevive a recargas completas; si el almacenamiento falla, se comporta como useState. */
export function useStoredState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return initial;
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== typeof initial || parsed === null) return initial;
      return typeof initial === "object" ? ({ ...initial, ...(parsed as object) } as T) : (parsed as T);
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Sin almacenamiento disponible: el laboratorio funciona igual, solo no recuerda.
    }
  }, [key, value]);

  return [value, setValue] as const;
}

/** Alto más repetido de un conjunto: es el que deberían compartir todas las tarjetas de la cuadrícula. */
export function referenceHeight(heights: number[]): number | null {
  const counts = new Map<number, number>();
  let best: number | null = null;
  for (const height of heights) {
    const count = (counts.get(height) ?? 0) + 1;
    counts.set(height, count);
    if (best === null || count > (counts.get(best) ?? 0)) best = height;
  }
  return best;
}
