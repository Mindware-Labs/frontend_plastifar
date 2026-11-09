import { Trash2 } from "lucide-react";
import { useState, type Dispatch, type SetStateAction } from "react";
import { cannedApi } from "../../../api/canned";
import type { ConfirmDialogProps } from "../../../components/ui/ConfirmDialog";
import { useReceipts } from "../../../context/useReceipts";
import type { CannedResponseResponse } from "../../../types/api";
import { parseCanned } from "../cannedHelpers";

interface UseTemplateDeletionParams {
  selectedIds: number[];
  setSelectedIds: Dispatch<SetStateAction<number[]>>;
  previewItem: CannedResponseResponse | null;
  setPreviewItem: (item: CannedResponseResponse | null) => void;
  reloadAll: () => void;
}

/** Confirmación y borrado de una plantilla o de la selección en lote. */
export function useTemplateDeletion({
  selectedIds,
  setSelectedIds,
  previewItem,
  setPreviewItem,
  reloadAll,
}: UseTemplateDeletionParams) {
  const receipts = useReceipts();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmation, setConfirmation] = useState<Omit<ConfirmDialogProps, "onClose"> | null>(null);

  function askDelete(item: CannedResponseResponse) {
    const { cleanTitle } = parseCanned(item.title, item.body, item.categoryName);
    setConfirmation({
      tone: "danger",
      icon: Trash2,
      title: "Eliminar plantilla",
      description: (
        <>
          Se eliminará <strong className="font-semibold text-ink">{cleanTitle}</strong>. Los correos ya
          enviados con ella no cambian.
        </>
      ),
      confirmLabel: "Eliminar",
      onConfirm: async () => {
        setBusyId(item.id);
        try {
          await cannedApi.remove(item.id);
          receipts.done({ action: "eliminar-plantilla", title: "Plantilla eliminada", detail: cleanTitle });
          if (previewItem?.id === item.id) {
            setPreviewItem(null);
          }
          setSelectedIds((prev) => prev.filter((id) => id !== item.id));
          reloadAll();
        } catch (err) {
          receipts.failed({
            action: "eliminar-plantilla",
            title: "No se pudo eliminar la plantilla",
            detail: err instanceof Error ? err.message : undefined,
          });
        } finally {
          setBusyId(null);
        }
      },
    });
  }

  function askBulkDelete() {
    const count = selectedIds.length;
    if (count === 0) return;

    setConfirmation({
      tone: "danger",
      icon: Trash2,
      title: `Eliminar ${count} ${count === 1 ? "plantilla" : "plantillas"}`,
      description: (
        <>
          Se eliminarán <strong className="font-semibold text-ink">{count} plantillas</strong> seleccionadas.
          Esta acción no se puede deshacer.
        </>
      ),
      confirmLabel: "Eliminar seleccionadas",
      onConfirm: async () => {
        try {
          await cannedApi.bulkDelete(selectedIds);
          receipts.done({
            action: "eliminar-plantillas-lote",
            title: "Plantillas eliminadas",
            detail: `${count} ${count === 1 ? "plantilla" : "plantillas"}`,
          });
        } catch {
          // Fallback individual si falla en lote
          let deleted = 0;
          for (const id of selectedIds) {
            try {
              await cannedApi.remove(id);
              deleted++;
            } catch {}
          }
          if (deleted === count) {
            receipts.done({ action: "eliminar-plantillas-lote", title: "Plantillas eliminadas", detail: `${count} plantillas` });
          } else {
            receipts.failed({
              action: "eliminar-plantillas-lote",
              title: "No se pudieron eliminar todas las plantillas",
              detail: `Se eliminaron ${deleted} de ${count}`,
            });
          }
        }
        setSelectedIds([]);
        reloadAll();
      },
    });
  }

  return { busyId, confirmation, setConfirmation, askDelete, askBulkDelete };
}
