import { useRef } from "react";
import { useDialogMotion } from "../../hooks/useDialogMotion";
import { useModalAnimation } from "../../hooks/useModalAnimation";

interface EnterpriseFormExitOptions<T> {
  /** En modo página la salida la anima el propio panel; en modal, el `Modal`. */
  inline: boolean;
  onSaved: (saved: T) => void;
  onClose: () => void;
  /** En modal, tras guardar se cierra sin animar la salida (así lo hace la reclamación). */
  closeModalOnSave?: boolean;
}

/** Salida animada de un formulario empresarial (PF-FOR): avisa `onSaved` o `onClose` según cómo terminó. */
export function useEnterpriseFormExit<T>({ inline, onSaved, onClose, closeModalOnSave = false }: EnterpriseFormExitOptions<T>) {
  const savedResultRef = useRef<T | null>(null);
  const modalAnimation = useModalAnimation();
  const inlineMotion = useDialogMotion(() => {
    if (savedResultRef.current) onSaved(savedResultRef.current);
    else onClose();
  });
  const requestClose = inline ? inlineMotion.requestClose : modalAnimation.requestClose;

  /** En página entrega lo guardado al terminar la salida; en modal lo entrega ya y empieza a cerrar. */
  const exitWithSaved = (saved: T) => {
    if (inline) {
      savedResultRef.current = saved;
      requestClose();
      return;
    }
    onSaved(saved);
    if (closeModalOnSave) onClose();
    else requestClose();
  };

  return {
    requestClose,
    isExiting: inline ? inlineMotion.isExiting : modalAnimation.isExiting,
    panelRef: inlineMotion.panelRef,
    exitWithSaved,
  };
}
