import { useLayoutEffect, useRef, useState } from "react";
import { DIALOG_SELECTOR, DialogAnchoredNotice, findTopDialog } from "../app/DialogAnchoredNotice";
import { ReceiptCard } from "../app/ReceiptStack";
import { Alert } from "./Alert";

/**
 * Error de un formulario modal: una tarjeta persistente sobre el diálogo, a la vista aunque
 * el formulario haga scroll. Fuera de un diálogo cae al `Alert` de siempre, en su sitio.
 */
export function FormErrorNotice({ message, onDismiss }: { message: string; onDismiss?: () => void }) {
  const markerRef = useRef<HTMLSpanElement>(null);
  // undefined: aún sin medir; null: no hay diálogo y se muestra en línea.
  const [anchor, setAnchor] = useState<HTMLElement | null | undefined>(undefined);
  const [dismissed, setDismissed] = useState(false);

  useLayoutEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setAnchor(markerRef.current?.closest<HTMLElement>(DIALOG_SELECTOR) ?? findTopDialog());
  }, []);

  useLayoutEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setDismissed(false);
  }, [message]);

  if (anchor === null) return <Alert variant="error">{message}</Alert>;

  return (
    <>
      <span ref={markerRef} hidden />
      {anchor && !dismissed && (
        <DialogAnchoredNotice anchor={anchor} onOrphan={() => setDismissed(true)}>
          <ReceiptCard
            staticPreview
            receipt={{ id: 0, action: "form-error", kind: "failed", title: message, count: 1 }}
            onDismiss={() => {
              setDismissed(true);
              onDismiss?.();
            }}
          />
        </DialogAnchoredNotice>
      )}
    </>
  );
}
