import { useSyncExternalStore } from "react";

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

// Con zoom de pellizco el viewport visual también se achica, sin que haya teclado: se ignora.
function getTop() {
  const viewport = window.visualViewport;
  return viewport && viewport.scale <= 1.01 ? Math.round(viewport.offsetTop) : 0;
}

function getHeight() {
  const viewport = window.visualViewport;
  return viewport && viewport.scale <= 1.01 ? Math.round(viewport.height) : window.innerHeight;
}

/**
 * Zona realmente visible de la pantalla: sin el teclado ni las barras del navegador.
 * Una capa `fixed` con `top` y `height` de aquí llena justo lo que se ve, sin depender de la altura de la página.
 */
export function useVisibleViewport(): { top: number; height: number } {
  const top = useSyncExternalStore(subscribe, getTop, () => 0);
  const height = useSyncExternalStore(subscribe, getHeight, () => 0);
  return { top, height };
}
