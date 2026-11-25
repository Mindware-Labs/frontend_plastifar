import { useLayoutEffect, useRef, type ReactNode, type Ref } from "react";
import { useVisibleViewport } from "../../hooks/useVisibleViewport";
import { createPortal } from "../../lib/portal";

interface MailPhoneLayerProps {
  label: string;
  children: ReactNode;
  /** La entrada animada la maneja quien la monta (el redactor lo hace con su propio movimiento). */
  animateIn?: boolean;
  /** Se está yendo: sale con su animación y no admite toques. */
  exiting?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Capa a pantalla completa sobre la lista, para leer o redactar en teléfono. Ocupa exactamente lo que se ve
 * (sin el teclado ni las barras del navegador), igual que los diálogos: así el teclado nunca la encoge ni la tapa.
 * Queda por debajo de los avisos (con su «Deshacer») y de los diálogos.
 */
export function MailPhoneLayer({ label, children, animateIn = true, exiting = false, ref }: MailPhoneLayerProps) {
  const viewport = useVisibleViewport();
  const innerRef = useRef<HTMLDivElement | null>(null);

  function setRef(node: HTMLDivElement | null) {
    innerRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }

  // Un portal no lo oculta la pantalla en reserva: al salir de Bandeja (p. ej. al abrir un ticket) la capa se esconde sola y vuelve al regresar.
  useLayoutEffect(() => {
    const node = innerRef.current;
    node?.style.removeProperty("display");
    return () => {
      node?.style.setProperty("display", "none");
    };
  }, []);

  return createPortal(
    <div
      ref={setRef}
      role="dialog"
      aria-label={label}
      aria-hidden={exiting || undefined}
      inert={exiting ? true : undefined}
      style={{ top: viewport.top, height: viewport.height || undefined }}
      className={`plf-mail-sheet plf-touch-fields fixed inset-x-0 bottom-0 z-[25] flex flex-col overflow-hidden bg-white ${
        exiting ? "animate-plf-side-panel-out pointer-events-none" : animateIn ? "animate-plf-side-panel-in" : ""
      }`}
    >
      {children}
    </div>,
    document.body,
  );
}
