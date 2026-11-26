import { useEffect, useRef, type RefObject } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { HOTKEYS } from "../lib/hotkeys";
import { openOverlay, type OverlayHandle } from "./overlayStack";

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Conducta comun de los dialogos: fondo bloqueado, Escape, foco atrapado y devuelto al cerrar. */
export function useDialogBehavior(panelRef: RefObject<HTMLElement | null>, onClose: () => void) {
  // Estabiliza referencias de cierre para evitar reinicios de foco.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  // Escape cierra solo la capa de arriba: un diálogo de confirmación encima se cierra primero.
  const overlayRef = useRef<OverlayHandle | null>(null);
  useHotkeys(HOTKEYS.close.keys, () => closeRef.current(), {
    enableOnFormTags: true,
    enableOnContentEditable: true,
    description: HOTKEYS.close.description,
    ignoreEventWhen: () => !overlayRef.current?.isTop(),
  });

  useEffect(() => {
    const overlay = openOverlay();
    overlayRef.current = overlay;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // El foco entra al primer campo, no al aspa: se llega a escribir de inmediato.
    // En táctil no: enfocar un campo levanta el teclado de golpe y tapa medio diálogo; se escribe al tocar el campo.
    const panel = panelRef.current;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const firstField = touch
      ? null
      : panel?.querySelector<HTMLElement>("input:not([type='hidden']):not([data-skip-autofocus]), select, textarea");
    (firstField ?? panel?.querySelector<HTMLElement>("button"))?.focus({ preventScroll: true });

    // La trampa de Tab no es un atajo: es el comportamiento de foco del diálogo y se queda nativa.
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Tab" || !panel) return;

      // Trampa de foco: el tabulador no debe escaparse al fondo de la pagina.
      const items = Array.from(panel.querySelectorAll<HTMLElement>(focusableSelector));
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      overlay.close();
      if (overlayRef.current === overlay) overlayRef.current = null;
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
      // Solo restaurar el foco al elemento anterior si el diálogo realmente se
      // desmontó del DOM. En desarrollo (React StrictMode) el efecto se ejecuta
      // dos veces: restaurar el foco sincrónicamente provoca un evento blur prematuro
      // en el primer campo, disparando errores de validación nada más abrir la modal.
      requestAnimationFrame(() => {
        if (!panel || !document.contains(panel)) {
          previouslyFocused?.focus();
        }
      });
    };
  }, [panelRef]);
}
