import { useSyncExternalStore, type RefObject } from "react";

function subscribe(onChange: () => void) {
  const viewport = window.visualViewport;
  if (!viewport) return () => {};
  viewport.addEventListener("resize", onChange);
  viewport.addEventListener("scroll", onChange);
  return () => {
    viewport.removeEventListener("resize", onChange);
    viewport.removeEventListener("scroll", onChange);
  };
}

function getSnapshot() {
  const viewport = window.visualViewport;
  // Con zoom de pellizco el viewport visual también se achica, sin que haya teclado.
  if (!viewport || viewport.scale > 1.01) return 0;
  return Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop));
}

/**
 * Cuánto del borde inferior de un elemento tapa el teclado, medido sobre el propio elemento y no sobre la ventana:
 * así no depende de cómo cada navegador cuenta sus barras. Quien lo usa aplica ese valor (más un respiro) como margen inferior.
 */
export function useKeyboardOverlap(ref: RefObject<HTMLElement | null>): number {
  const getOverlap = () => {
    const element = ref.current;
    const viewport = window.visualViewport;
    if (!element || !viewport || viewport.scale > 1.01) return 0;
    // El borde sin el margen que se aplica a sí mismo el elemento, para que la medida no se realimente.
    const margin = parseFloat(getComputedStyle(element).marginBottom) || 0;
    const bottom = element.getBoundingClientRect().bottom + margin;
    return Math.max(0, Math.round(bottom - (viewport.offsetTop + viewport.height)));
  };
  return useSyncExternalStore(subscribe, getOverlap, () => 0);
}

/** Alto que el teclado en pantalla le quita al viewport visual (0 sin teclado): para anclar hojas por encima de él. */
export function useKeyboardInset(): number {
  return useSyncExternalStore(subscribe, getSnapshot, () => 0);
}
