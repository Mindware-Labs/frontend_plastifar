import { useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { useVisibleViewport } from "../../hooks/useVisibleViewport";

interface MailPhoneLayerProps {
  label: string;
  children: ReactNode;
  /** La entrada animada la maneja quien la monta (el redactor lo hace con su propio movimiento). */
  animateIn?: boolean;
  ref?: Ref<HTMLDivElement>;
}

/**
 * Capa a pantalla completa sobre la lista, para leer una conversación en teléfono. Vive dentro de la página
 * —y no en un portal— para que los avisos (con su «Deshacer») sigan viéndose por encima.
 * Con el teclado abierto su borde inferior sube hasta él, de modo que lo escrito nunca queda tapado.
 */
export function MailPhoneLayer({ label, children, animateIn = true, ref }: MailPhoneLayerProps) {
  const viewport = useVisibleViewport();
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [keyboardGap, setKeyboardGap] = useState(0);

  function setRef(node: HTMLDivElement | null) {
    innerRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  }

  // Lo que el teclado le quita a la ventana por debajo del borde de la capa, medido sobre la propia capa.
  useLayoutEffect(() => {
    const node = innerRef.current;
    if (!node) return;
    if (!viewport.keyboardOpen) {
      setKeyboardGap(0);
      return;
    }
    // El borde sin el margen que ya se aplica a sí misma, para que la medida no se realimente.
    const margin = parseFloat(getComputedStyle(node).marginBottom) || 0;
    const bottom = node.getBoundingClientRect().bottom + margin;
    setKeyboardGap(Math.max(0, Math.round(bottom - (viewport.top + viewport.height))));
  }, [viewport.keyboardOpen, viewport.top, viewport.height]);

  return (
    <div
      ref={setRef}
      role="dialog"
      aria-label={label}
      style={keyboardGap > 0 ? { marginBottom: keyboardGap } : undefined}
      className={`plf-mail-sheet plf-touch-fields absolute inset-x-[-0.75rem] bottom-[-0.75rem] top-0 z-20 flex flex-col overflow-hidden bg-white ${
        animateIn ? "animate-plf-side-panel-in" : ""
      }`}
    >
      {children}
    </div>
  );
}
