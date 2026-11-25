import { Ban, CheckCircle2, Trash2 } from "lucide-react";
import { useState } from "react";
import { ApiError } from "../../../api/client";
import { sedesApi } from "../../../api/sedes";
import type { ConfirmDialogProps } from "../../../components/ui/ConfirmDialog";
import { useReceipts } from "../../../context/useReceipts";
import { useActionErrorReceipt } from "../../../hooks/useNoticeReceipts";
import type { Sede } from "../../../types/sedes";

interface UseSedeActionsOptions {
  selectedIds: ReadonlySet<number>;
  clearSelection: () => void;
  refresh: () => void;
}

/** Acciones por fila y en lote (reactivar, desactivar, eliminar) con confirmación y recibo. */
export function useSedeActions({ selectedIds, clearSelection, refresh }: UseSedeActionsOptions) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Omit<ConfirmDialogProps, "onClose"> | null>(null);
  const receipts = useReceipts();

  useActionErrorReceipt(actionError, "sedes-action");

  async function runBulk(action: "activate" | "deactivate" | "delete") {
    if (selectedIds.size === 0) return;
    setBulkBusy(true);
    setActionError(null);
    try {
      const result = await sedesApi.bulk({
        ids: Array.from(selectedIds),
        action,
      });
      if (result.updatedCount < result.totalRequested) {
        const skipped = result.totalRequested - result.updatedCount;
        setActionError(
          action === "delete"
            ? `Se eliminaron ${result.updatedCount} de ${result.totalRequested}. ${skipped} tienen departamentos asignados.`
            : `Se actualizaron ${result.updatedCount} de ${result.totalRequested} sedes.`,
        );
      } else {
        const titles = { activate: "Sedes activadas", deactivate: "Sedes desactivadas", delete: "Sedes eliminadas" };
        receipts.done({
          action: `${action}-sedes-lote`,
          title: titles[action],
          detail: `${result.updatedCount} ${result.updatedCount === 1 ? "sede" : "sedes"}`,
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
      title: `Reactivar ${selectedIds.size} sedes`,
      description: "Volverán a ofrecerse al asignar sede a un departamento.",
      confirmLabel: "Reactivar",
      onConfirm: () => runBulk("activate"),
    });
  }

  function askBulkDeactivate() {
    setConfirmation({
      tone: "warn",
      icon: Ban,
      title: `Desactivar ${selectedIds.size} sedes`,
      description: "Dejarán de ofrecerse en selectores; los departamentos que ya las usan las conservan.",
      confirmLabel: "Desactivar",
      onConfirm: () => runBulk("deactivate"),
    });
  }

  function askBulkDelete() {
    setConfirmation({
      tone: "danger",
      icon: Trash2,
      title: `Eliminar ${selectedIds.size} sedes`,
      description:
        "Solo se borran las que no tienen departamentos. Las demás se omitirán; desactívalas si no las necesitas.",
      confirmLabel: "Eliminar",
      onConfirm: () => runBulk("delete"),
    });
  }

  function askToggle(sede: Sede) {
    const willDeactivate = sede.isActive;
    setConfirmation({
      tone: "warn",
      icon: willDeactivate ? Ban : CheckCircle2,
      title: willDeactivate ? "Desactivar sede" : "Reactivar sede",
      description: willDeactivate ? (
        <>
          <strong className="font-semibold text-ink">{sede.name}</strong> dejará de ofrecerse al
          asignar sede a un departamento.{" "}
          {sede.departmentCount > 0 ? (
            <>
              {sede.departmentCount}{" "}
              {sede.departmentCount === 1
                ? "departamento la conserva asignada."
                : "departamentos la conservan asignada."}
            </>
          ) : (
            <>No hay ningún departamento asignado a ella.</>
          )}
        </>
      ) : (
        <>
          <strong className="font-semibold text-ink">{sede.name}</strong> vuelve a estar disponible
          para asociarle departamentos.
        </>
      ),
      confirmLabel: willDeactivate ? "Desactivar" : "Reactivar",
      onConfirm: async () => {
        setBusyId(sede.id);
        try {
          const current = await sedesApi.get(sede.id);
          await sedesApi.update(current.id, {
            name: current.name,
            address: current.address,
            isActive: !current.isActive,
          });
          receipts.done({
            action: current.isActive ? "reactivar-sede" : "desactivar-sede",
            title: current.isActive ? "Sede desactivada" : "Sede reactivada",
            detail: current.name,
          });
          refresh();
        } catch (err) {
          receipts.failed({
            action: "toggle-sede",
            title: "No se pudo cambiar el estado de la sede",
            detail: err instanceof Error ? err.message : undefined,
          });
        } finally {
          setBusyId(null);
        }
      },
    });
  }

  function askDelete(sede: Sede) {
    setConfirmation({
      tone: "danger",
      icon: Trash2,
      title: "Eliminar sede",
      description: (
        <>
          <strong className="font-semibold text-ink">{sede.name}</strong> se eliminará de forma
          permanente.
        </>
      ),
      confirmLabel: "Eliminar",
      onConfirm: async () => {
        setBusyId(sede.id);
        try {
          await sedesApi.remove(sede.id);
          receipts.done({ action: "eliminar-sede", title: "Sede eliminada", detail: sede.name });
          refresh();
        } catch (err) {
          receipts.failed({
            action: "eliminar-sede",
            title: "No se pudo eliminar la sede",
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
    confirmation,
    closeConfirmation: () => setConfirmation(null),
    askBulkActivate,
    askBulkDeactivate,
    askBulkDelete,
    askToggle,
    askDelete,
  };
}
