import { Ban, CheckCircle2, Trash2 } from "lucide-react";
import { useState } from "react";
import { ApiError } from "../../../api/client";
import { rolesApi } from "../../../api/roles";
import type { ConfirmDialogProps } from "../../../components/ui/ConfirmDialog";
import { useReceipts } from "../../../context/useReceipts";
import { useActionErrorReceipt } from "../../../hooks/useNoticeReceipts";
import type { RoleResponse } from "../../../types/api";
import { bulkOutcome, type BulkAction } from "./roleListModel";

interface UseRoleActionsOptions {
  selectedIds: Set<number>;
  clearSelection: () => void;
  refresh: () => void;
}

/** Acciones en lote y por fila sobre roles, con sus confirmaciones. */
export function useRoleActions({ selectedIds, clearSelection, refresh }: UseRoleActionsOptions) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const receipts = useReceipts();
  const [confirmation, setConfirmation] = useState<Omit<ConfirmDialogProps, "onClose"> | null>(
    null,
  );

  useActionErrorReceipt(actionError, "roles-action");

  async function runBulk(action: BulkAction) {
    if (selectedIds.size === 0) return;
    setBulkBusy(true);
    setActionError(null);
    try {
      const result = await rolesApi.bulk({
        ids: Array.from(selectedIds),
        action,
      });
      const outcome = bulkOutcome(action, result);
      if (outcome.kind === "partial") {
        setActionError(outcome.message);
      } else {
        receipts.done({
          action: `${action}-roles-lote`,
          title: outcome.title,
          detail: outcome.detail,
        });
      }
      clearSelection();
      refresh();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "No se pudo completar la acción en lote");
    } finally {
      setBulkBusy(false);
    }
  }

  function askBulkActivate() {
    setConfirmation({
      tone: "warn",
      icon: CheckCircle2,
      title: `Activar ${selectedIds.size} roles`,
      description: "Los roles personalizados seleccionados volverán a poder asignarse.",
      confirmLabel: "Activar",
      onConfirm: () => runBulk("activate"),
    });
  }

  function askBulkDeactivate() {
    setConfirmation({
      tone: "warn",
      icon: Ban,
      title: `Desactivar ${selectedIds.size} roles`,
      description: (
        <>
          Quienes los tengan asignados perderán la sesión activa. Los roles del sistema no se
          modifican.
        </>
      ),
      confirmLabel: "Desactivar",
      onConfirm: () => runBulk("deactivate"),
    });
  }

  function askBulkDelete() {
    setConfirmation({
      tone: "danger",
      icon: Trash2,
      title: `Eliminar ${selectedIds.size} roles`,
      description: (
        <>
          Solo se borran los personalizados sin personal asignado ni uso como rol predeterminado. El
          resto se omitirá.
        </>
      ),
      confirmLabel: "Eliminar",
      onConfirm: () => runBulk("delete"),
    });
  }

  function askDelete(role: RoleResponse) {
    setConfirmation({
      tone: "danger",
      icon: Trash2,
      title: "Eliminar rol",
      description: (
        <>
          Se eliminará el rol <strong className="font-semibold text-ink">{role.name}</strong>. Esta
          acción no se puede deshacer. Si ya está asignado a alguien, desactívalo en su lugar.
        </>
      ),
      confirmLabel: "Eliminar",
      onConfirm: async () => {
        setBusyId(role.id);
        try {
          await rolesApi.remove(role.id);
          receipts.done({ action: "eliminar-rol", title: "Rol eliminado", detail: role.name });
          refresh();
        } catch (err) {
          receipts.failed({
            action: "eliminar-rol",
            title: "No se pudo eliminar el rol",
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
    bulkBusy,
    receipts,
    confirmation,
    setConfirmation,
    askBulkActivate,
    askBulkDeactivate,
    askBulkDelete,
    askDelete,
  };
}
