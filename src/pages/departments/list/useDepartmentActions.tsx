import { Ban, CheckCircle2, Trash2 } from "lucide-react";
import { useState } from "react";
import { departmentsApi, type BulkDepartmentSkipped } from "../../../api/departments";
import type { ConfirmDialogProps } from "../../../components/ui/ConfirmDialog";
import { useReceipts } from "../../../context/useReceipts";
import type { DepartmentResponse } from "../../../types/api";
import { BULK_TITLES, type BulkAction } from "./departmentListModel";

interface UseDepartmentActionsOptions {
  selectedIds: ReadonlySet<number>;
  clearSelection: () => void;
  refresh: () => void;
}

/** Acciones por fila y en lote (activar, desactivar, sede, eliminar) con confirmación y recibo. */
export function useDepartmentActions({ selectedIds, clearSelection, refresh }: UseDepartmentActionsOptions) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmation, setConfirmation] = useState<Omit<ConfirmDialogProps, "onClose"> | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const receipts = useReceipts();
  const [bulkSedeModalOpen, setBulkSedeModalOpen] = useState(false);
  const [selectedBulkSedeId, setSelectedBulkSedeId] = useState<string>("");
  /** Lo que un borrado en lote dejó en su sitio y por qué; se muestra al terminar. */
  const [skippedReport, setSkippedReport] = useState<{ deleted: number; skipped: BulkDepartmentSkipped[] } | null>(null);

  async function runBulk(action: BulkAction, sedeId?: number | null) {
    if (selectedIds.size === 0) return;
    setBulkBusy(true);
    try {
      const result = await departmentsApi.bulk({
        ids: Array.from(selectedIds),
        action,
        sedeId,
      });
      const skipped = result.skipped ?? [];
      const count = action === "delete" ? result.affected : selectedIds.size;
      if (count > 0) {
        receipts.done({
          action: `${action}-departamentos-lote`,
          title: BULK_TITLES[action],
          detail: `${count} ${count === 1 ? "departamento" : "departamentos"}`,
        });
      }
      // El recibo no cabe para una lista de motivos: lo omitido se explica aparte,
      // nombre por nombre, para que se sepa qué resolver antes de reintentar.
      if (skipped.length > 0) setSkippedReport({ deleted: result.affected, skipped });
      clearSelection();
      refresh();
    } catch (err) {
      receipts.failed({
        action: `${action}-departamentos-lote`,
        title: "No se pudo completar la acción en lote",
        detail: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBulkBusy(false);
    }
  }

  function askBulkActivate() {
    setConfirmation({
      tone: "warn",
      icon: CheckCircle2,
      title: `Activar ${selectedIds.size} departamentos`,
      description: (
        <>
          Los <strong className="font-semibold text-ink">{selectedIds.size}</strong> departamentos
          seleccionados volverán a estar disponibles al asignar personal y encolar tickets.
        </>
      ),
      confirmLabel: "Activar",
      onConfirm: () => runBulk("activate"),
    });
  }

  function askBulkDeactivate() {
    setConfirmation({
      tone: "warn",
      icon: Ban,
      title: `Desactivar ${selectedIds.size} departamentos`,
      description: (
        <>
          Dejarán de ofrecerse al asignar tickets nuevos. Quien ya los tenga asignados los
          conserva.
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
      title: `Eliminar ${selectedIds.size} departamentos`,
      description: (
        <>
          Se omiten los que tengan subdepartamentos, colaboradores, accesos concedidos o temas,
          buzones y tareas que dependan de ellos. Al terminar verás cuáles y por qué.
        </>
      ),
      confirmLabel: "Eliminar seleccionados",
      onConfirm: () => runBulk("delete"),
    });
  }

  function openBulkSede() {
    setSelectedBulkSedeId("");
    setBulkSedeModalOpen(true);
  }

  async function saveBulkSede() {
    // Un departamento no puede quedar sin sede: sin elegir una no se guarda.
    if (selectedBulkSedeId === "") return;
    await runBulk("set-sede", Number(selectedBulkSedeId));
    setBulkSedeModalOpen(false);
  }

  function askToggle(department: DepartmentResponse) {
    setConfirmation({
      tone: "warn",
      icon: department.isActive ? Ban : CheckCircle2,
      title: department.isActive ? "Desactivar departamento" : "Reactivar departamento",
      description: department.isActive ? (
        <>
          <strong className="font-semibold text-ink">{department.name}</strong> dejará de ofrecerse
          al asignar personal o encolar un ticket.{" "}
          {(department.staffCount ?? 0) > 0 ? (
            <>
              {department.staffCount}{" "}
              {department.staffCount === 1
                ? "colaborador lo conserva"
                : "colaboradores lo conservan"}{" "}
              como departamento primario.
            </>
          ) : (
            <>No hay nadie asignado a él.</>
          )}
        </>
      ) : (
        <>
          <strong className="font-semibold text-ink">{department.name}</strong> vuelve a estar
          disponible al asignar personal y al encolar un ticket.
        </>
      ),
      confirmLabel: department.isActive ? "Desactivar" : "Reactivar",
      onConfirm: async () => {
        setBusyId(department.id);
        try {
          const current = await departmentsApi.get(department.id);
          await departmentsApi.update(current.id, {
            name: current.name,
            parentId: current.parentId ?? null,
            sedeId: current.sedeId ?? null,
            isActive: !current.isActive,
            type: current.type ?? "Publico",
            defaultRoleId: current.defaultRoleId ?? null,
            mailboxId: current.mailboxId ?? null,
            managerStaffId: current.managerStaffId ?? null,
          });
          receipts.done({
            action: current.isActive ? "reactivar-departamento" : "desactivar-departamento",
            title: current.isActive ? "Departamento desactivado" : "Departamento reactivado",
            detail: current.name,
          });
          refresh();
        } catch (err) {
          receipts.failed({
            action: "toggle-departamento",
            title: department.isActive
              ? "No se pudo desactivar el departamento"
              : "No se pudo reactivar el departamento",
            detail: err instanceof Error ? err.message : undefined,
          });
        } finally {
          setBusyId(null);
        }
      },
    });
  }

  function askDelete(department: DepartmentResponse) {
    setConfirmation({
      tone: "danger",
      icon: Trash2,
      title: "Eliminar departamento",
      description: (
        <>
          Se eliminará <strong className="font-semibold text-ink">{department.name}</strong> de forma
          definitiva. Esta acción no se puede deshacer.
        </>
      ),
      confirmLabel: "Eliminar",
      onConfirm: async () => {
        setBusyId(department.id);
        try {
          await departmentsApi.remove(department.id);
          receipts.done({ action: "eliminar-departamento", title: "Departamento eliminado", detail: department.name });
          refresh();
        } catch (err) {
          receipts.failed({
            action: "eliminar-departamento",
            title: "No se pudo eliminar el departamento",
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
    bulkSedeModalOpen,
    skippedReport,
    closeSkippedReport: () => setSkippedReport(null),
    closeBulkSede: () => setBulkSedeModalOpen(false),
    selectedBulkSedeId,
    setSelectedBulkSedeId,
    openBulkSede,
    saveBulkSede,
    askBulkActivate,
    askBulkDeactivate,
    askBulkDelete,
    askToggle,
    askDelete,
  };
}
