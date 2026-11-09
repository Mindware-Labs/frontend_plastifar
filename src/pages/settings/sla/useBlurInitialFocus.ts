import { useEffect } from "react";

/** Evita que el foco se coloque automáticamente en el primer campo al entrar. */
export function useBlurInitialFocus() {
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLSelectElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        document.activeElement.blur();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
}
