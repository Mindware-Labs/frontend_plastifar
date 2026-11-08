import { Trash2 } from "lucide-react";
import { useState } from "react";
import { ApiError } from "../../../api/client";
import { emailsApi } from "../../../api/emails";
import type { ConfirmDialogProps } from "../../../components/ui/ConfirmDialog";
import { useReceipts } from "../../../context/useReceipts";
import type { EmailBulkAction } from "../../../types/api";
import {
  BULK,
  bulkClosesOpen,
  deleteConfirmText,
  emptyTrashConfirmText,
  emptyTrashReceiptDetail,
  type FolderKey,
} from "./inboxModel";

interface UseBulkActionsOptions {
  folder: FolderKey;
  selectedId: number | null;
  setSelectedId: (id: number | null) => void;
  checked: ReadonlySet<number>;
  setChecked: (checked: Set<number>) => void;
  refresh: () => void;
  /** Lo borrado de forma definitiva pasa antes por esta confirmación. */
  setConfirmation: (confirmation: Omit<ConfirmDialogProps, "onClose">) => void;
  trashTotal: number;
}

/** Acciones sobre lo marcado (con deshacer en el recibo) y vaciar la papelera. */
export function useBulkActions({
  folder,
  selectedId,
  setSelectedId,
  checked,
  setChecked,
  refresh,
  setConfirmation,
  trashTotal,
}: UseBulkActionsOptions) {
  const receipts = useReceipts();
  const [busy, setBusy] = useState(false);

  async function runBulk(action: EmailBulkAction, ids: number[]) {
    const info = BULK[action];
    setBusy(true);

    if (bulkClosesOpen(action, folder) && selectedId !== null && ids.includes(selectedId)) {
      setSelectedId(null);
    }
    setChecked(new Set());

    try {
      const { affected } = await emailsApi.bulk(ids, action);
      const kept = ids.length - affected;
      const undo = info.undo;

      receipts.done({
        action: info.receipt,
        title: info.done(affected),
        detail: action === "delete" && kept > 0 ? `${kept} con ticket se conservan como historial` : undefined,
        undo: undo
          ? {
              label: undo.label,
              run: async () => {
                await emailsApi.bulk(ids, undo.action);
                refresh();
              },
            }
          : undefined,
      });

      refresh();
    } catch (err) {
      receipts.failed({
        action: info.receipt,
        title: info.failed,
        detail: err instanceof ApiError ? err.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  }

  function handleBulk(action: EmailBulkAction) {
    const ids = [...checked];
    if (ids.length === 0 || busy) return;

    if (action !== "delete") {
      void runBulk(action, ids);
      return;
    }

    setConfirmation({
      tone: "danger",
      eyebrow: "Papelera",
      title: "Eliminar definitivamente",
      description: deleteConfirmText(ids.length),
      confirmLabel: "Eliminar",
      icon: Trash2,
      onConfirm: () => runBulk("delete", ids),
    });
  }

  function confirmEmptyTrash() {
    setConfirmation({
      tone: "danger",
      eyebrow: "Papelera",
      title: "Vaciar la papelera",
      description: emptyTrashConfirmText(trashTotal),
      confirmLabel: "Vaciar papelera",
      icon: Trash2,
      onConfirm: async () => {
        const result = await emailsApi.emptyTrash();
        receipts.done({ action: "vaciar", title: "Papelera vaciada", detail: emptyTrashReceiptDetail(result) });
        setSelectedId(null);
        setChecked(new Set());
        refresh();
      },
    });
  }

  return { busy, handleBulk, confirmEmptyTrash };
}
