import { useEffect, useRef, type RefObject } from "react";
import { openOverlay } from "./overlayStack";

const focusableSelector =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"], [tabindex]:not([tabindex="-1"])';

/** Conducta comun de los dialogos: fondo bloqueado, Escape, foco atrapado y devuelto al cerrar. */
export function useDialogBehavior(panelRef: RefObject<HTMLElement | null>, onClose: () => void) {
  // Estabiliza referencias de cierre para evitar reinicios de foco.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const overlay = openOverlay();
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

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        // Un desplegable abierto dentro del dialogo (Select, calendario, hora,
        // orden) ya consumio este Escape para cerrarse solo el: no es para nosotros.
        if (event.defaultPrevented) return;
        if (overlay.isTop()) closeRef.current();
        return;
      }
      if (event.key !== "Tab" || !panel || !overlay.isTop()) return;

      // Trampa de foco: el tabulador no debe escaparse al fondo de la pagina.
      const items = Array.from(panel.querySelectorAll<HTMLElement>(focusableSelector));
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      // Foco fuera del panel y en el fondo (antes del panel en el documento, o en
      // ningun sitio): se devuelve al dialogo. Lo que queda DESPUES del panel son
      // capas abiertas desde el propio dialogo (calendario, listas portaleadas) y
      // gestionan su propio tabulador.
      const inBackground =
        !active ||
        active === document.body ||
        (!panel.contains(active) &&
          (panel.compareDocumentPosition(active) & Node.DOCUMENT_POSITION_PRECEDING) !== 0);
      if (inBackground) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      overlay.close();
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
      // Solo restaurar el foco al elemento anterior si el diálogo realmente se
      // desmontó del DOM. En desarrollo (React StrictMode) el efecto se ejecuta
      // dos veces: restaurar el foco sincrónicamente provoca un evento blur prematuro
      // en el primer campo, disparando errores de validación nada más abrir la modal.
      requestAnimationFrame(() => {
        if (!panel || !document.contains(panel)) {
          // Sin preventScroll, enfocar el boton que abrio el dialogo desplaza
          // cualquier ancestro que lo recorte, aunque sea `overflow-hidden`: el
          // <main> del layout lo es, y si la cabecera desborda (p. ej. «Nuevo
          // cliente» en /clientes) quedaba corrido en horizontal tras cerrar.
          previouslyFocused?.focus({ preventScroll: true });
        }
      });
    };
  }, [panelRef]);
}
