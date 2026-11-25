import { useEffect, useState } from "react";
import { prefersReducedMotion } from "../../../hooks/motion";

/**
 * Conserva el último valor no nulo mientras dura la animación de salida, para que lo que se cierra pueda irse
 * con suavidad en vez de desaparecer de golpe.
 */
export function useExitingValue<T>(value: T | null, exitMs: number): { shown: T | null; exiting: boolean } {
  const [shown, setShown] = useState<T | null>(value);

  // Un valor nuevo lo reemplaza al instante, también si el anterior aún se estaba yendo.
  if (value !== null && value !== shown) setShown(value);

  const exiting = value === null && shown !== null;

  useEffect(() => {
    if (!exiting) return;
    const timer = window.setTimeout(() => setShown(null), prefersReducedMotion() ? 0 : exitMs);
    return () => window.clearTimeout(timer);
  }, [exiting, exitMs]);

  return { shown, exiting };
}
