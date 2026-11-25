import { useEffect, useRef } from "react";

const MARK = "plfMailLayer";

/** La entrada actual del historial es la que abrió una capa de correo. */
const onLayerEntry = () => Boolean((window.history.state as Record<string, unknown> | null)?.[MARK]);

interface UsePhoneBackLayerOptions {
  /** Solo en teléfono: en escritorio la conversación es un panel y no hay nada que cerrar con «atrás». */
  enabled: boolean;
  /** Hay una capa abierta: la conversación o el redactor. */
  open: boolean;
  /** Cierra todas las capas. */
  onDismiss: () => void;
}

/**
 * En teléfono la conversación y el redactor ocupan toda la pantalla: el gesto «atrás» del sistema debe cerrarlas
 * y no sacar a la persona de Bandeja. Abrir una capa suma una entrada al historial; cerrarla desde la
 * interfaz la retira, y volver atrás la cierra.
 */
export function usePhoneBackLayer({ enabled, open, onDismiss }: UsePhoneBackLayerOptions) {
  const backPending = useRef(false);
  const dismissRef = useRef(onDismiss);

  useEffect(() => {
    dismissRef.current = onDismiss;
  });

  useEffect(() => {
    if (!enabled) return;
    function handlePop() {
      backPending.current = false;
      // Sin la marca en la entrada actual, quien volvió atrás dejó la capa.
      if (!onLayerEntry()) dismissRef.current();
    }
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    if (open && !onLayerEntry()) {
      window.history.pushState({ ...(window.history.state as object | null), [MARK]: true }, "");
    } else if (!open && onLayerEntry() && !backPending.current) {
      backPending.current = true;
      window.history.back();
    }
  }, [enabled, open]);
}
