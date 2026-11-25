import { useState } from "react";
import type { ConfirmDialogProps } from "../../components/ui/ConfirmDialog";
import { useReceipts, type ReceiptInput } from "../../context/useReceipts";

type Confirmation = Omit<ConfirmDialogProps, "onClose">;

/** Una acción de fila confirmada: los textos los pone cada sección. */
export interface CatalogRowAction<T> {
  /** Tono, icono, título, descripción y botón del diálogo. */
  confirm: (record: T) => Omit<Confirmation, "onConfirm">;
  /** Escribe en el servidor; devuelve el registro que nombra el recibo. */
  run: (record: T) => Promise<T>;
  /** Recibo de éxito, sobre lo que devolvió `run`. */
  done: (record: T) => ReceiptInput;
  /** Acción y título del recibo de fallo, sobre la fila pedida. */
  failed: (record: T) => { action: string; title: string };
}

/**
 * Desactivar/reactivar y eliminar una fila de un catálogo de Configuración:
 * diálogo de confirmación, fila ocupada mientras escribe, recibo y relectura.
 */
export function useCatalogRowActions<T extends { id: number }>({
  refresh,
  toggle,
  remove,
}: {
  refresh: () => void;
  toggle: CatalogRowAction<T>;
  /** Sin ella la sección no ofrece eliminar. */
  remove?: CatalogRowAction<T>;
}) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const receipts = useReceipts();

  function ask(action: CatalogRowAction<T>, record: T) {
    setConfirmation({
      ...action.confirm(record),
      onConfirm: async () => {
        setBusyId(record.id);
        try {
          const result = await action.run(record);
          receipts.done(action.done(result));
          refresh();
        } catch (err) {
          receipts.failed({
            ...action.failed(record),
            detail: err instanceof Error ? err.message : undefined,
          });
        } finally {
          setBusyId(null);
        }
      },
    });
  }

  return {
    busyId,
    confirmation,
    closeConfirmation: () => setConfirmation(null),
    askToggle: (record: T) => ask(toggle, record),
    askDelete: (record: T) => {
      if (remove) ask(remove, record);
    },
  };
}
