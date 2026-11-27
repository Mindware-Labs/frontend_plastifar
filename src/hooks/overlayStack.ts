/** Gestión de pila de capas modales para tecla Escape. */
const stack: symbol[] = [];

export interface OverlayHandle {
  /** True si ninguna capa se abrio encima de esta. */
  isTop: () => boolean;
  /** Baja idempotente: llamarla dos veces no toca a las demas capas. */
  close: () => void;
}

/** Hay al menos una capa abierta (diálogo, cajón, panel lateral, compositor): los atajos de página callan. */
export function hasOpenOverlay(): boolean {
  return stack.length > 0;
}

export function openOverlay(): OverlayHandle {
  const token = Symbol("overlay");
  stack.push(token);
  return {
    isTop: () => stack[stack.length - 1] === token,
    close: () => {
      const index = stack.lastIndexOf(token);
      if (index !== -1) stack.splice(index, 1);
    },
  };
}
