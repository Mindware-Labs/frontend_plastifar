import { LogOut, Trash2, UserCheck, UserX } from "lucide-react";
import { useState } from "react";
import { staffApi } from "../../../api/staff";
import type { ConfirmDialogProps } from "../../../components/ui/ConfirmDialog";
import { useReceipts } from "../../../context/useReceipts";
import type { StaffResponse } from "../../../types/api";
import { bulkFailureMessage, staffFullName } from "./staffListModel";

type Confirmation = Omit<ConfirmDialogProps, "onClose">;

interface RowReceipt {
  action: string;
  doneTitle: string;
  doneDetail?: string;
  failedTitle: string;
}

interface UseStaffActionsOptions {
  setConfirmation: (confirmation: Confirmation) => void;
  setBulkError: (message: string | null) => void;
  clearSelection: () => void;
  refresh: () => void;
}

/** Acciones confirmadas sobre un colaborador o sobre los marcados, con la fila ocupada mientras corren. */
export function useStaffActions({ setConfirmation, setBulkError, clearSelection, refresh }: UseStaffActionsOptions) {
  const receipts = useReceipts();
  const [busyId, setBusyId] = useState<number | null>(null);

  // De uno en uno a propósito: sin endpoint en lote, así un fallo no cancela al resto y se sabe quién quedó fuera.
  async function runOnMany(members: StaffResponse[], action: (id: number) => Promise<void>) {
    setBulkError(null);
    const failed: string[] = [];

    for (const member of members) {
      setBusyId(member.id);
      try {
        await action(member.id);
      } catch {
        failed.push(staffFullName(member));
      }
    }

    setBusyId(null);
    clearSelection();
    refresh();

    const message = bulkFailureMessage(failed);
    if (message) setBulkError(message);
  }

  /** Con recibo avisa del resultado; sin él, el error sube al diálogo de confirmación. */
  async function runOnRow(id: number, action: () => Promise<void>, receipt?: RowReceipt) {
    setBusyId(id);
    try {
      await action();
      if (receipt) receipts.done({ action: receipt.action, title: receipt.doneTitle, detail: receipt.doneDetail });
      refresh();
    } catch (err) {
      if (!receipt) throw err;
      receipts.failed({
        action: receipt.action,
        title: receipt.failedTitle,
        detail: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusyId(null);
    }
  }

  function askBulkRevokeSessions(members: StaffResponse[]) {
    setConfirmation({
      tone: "warn",
      icon: LogOut,
      title: `Cerrar sesiones de ${members.length} colaboradores`,
      description: (
        <>
          Se cerrarán todas las sesiones abiertas de{" "}
          <strong className="font-semibold text-ink">{members.map(staffFullName).join(", ")}</strong>, en cualquier
          dispositivo. Las cuentas siguen activas: podrán volver a entrar con su contraseña.
        </>
      ),
      confirmLabel: "Cerrar sesiones",
      onConfirm: () => runOnMany(members, staffApi.revokeSessions),
    });
  }

  // Reactivar no va en lote: encender accesos de varios a la vez es el riesgo que el módulo de permisos evita.
  function askBulkDeactivate(selected: StaffResponse[]) {
    const members = selected.filter((member) => member.isActive);
    setConfirmation({
      tone: "warn",
      icon: UserX,
      title: `Desactivar ${members.length} colaboradores`,
      description: (
        <>
          <strong className="font-semibold text-ink">{members.map(staffFullName).join(", ")}</strong> dejarán de poder
          iniciar sesión y sus sesiones abiertas se cerrarán. Las cuentas y su historial se conservan, y puedes
          reactivarlas una por una cuando quieras.
        </>
      ),
      confirmLabel: "Desactivar",
      onConfirm: () => runOnMany(members, staffApi.deactivate),
    });
  }

  function askDeactivate(member: StaffResponse) {
    setConfirmation({
      tone: "warn",
      icon: UserX,
      title: "Desactivar colaborador",
      description: (
        <>
          <strong className="font-semibold text-ink">{staffFullName(member)}</strong> dejará de poder iniciar sesión y
          sus sesiones abiertas se cerrarán. La cuenta y su historial se conservan, y puedes reactivarla cuando quieras.
        </>
      ),
      confirmLabel: "Desactivar",
      onConfirm: () =>
        runOnRow(member.id, () => staffApi.deactivate(member.id), {
          action: "desactivar-staff",
          doneTitle: "Colaborador desactivado",
          doneDetail: staffFullName(member),
          failedTitle: "No se pudo desactivar el colaborador",
        }),
    });
  }

  function askActivate(member: StaffResponse) {
    setConfirmation({
      tone: "warn",
      icon: UserCheck,
      title: "Reactivar colaborador",
      description: (
        <>
          <strong className="font-semibold text-ink">{staffFullName(member)}</strong> volverá a poder iniciar sesión con
          los accesos que ya tenía asignados. Revisa que sigan siendo los correctos antes de reactivarlo.
        </>
      ),
      confirmLabel: "Reactivar",
      onConfirm: () =>
        runOnRow(member.id, () => staffApi.activate(member.id), {
          action: "reactivar-staff",
          doneTitle: "Colaborador reactivado",
          doneDetail: staffFullName(member),
          failedTitle: "No se pudo reactivar el colaborador",
        }),
    });
  }

  function askRevokeSessions(member: StaffResponse) {
    setConfirmation({
      tone: "warn",
      icon: LogOut,
      title: "Cerrar sesiones",
      description: (
        <>
          Se cerrarán todas las sesiones abiertas de{" "}
          <strong className="font-semibold text-ink">{staffFullName(member)}</strong>, en cualquier dispositivo. La
          cuenta sigue activa: podrá volver a entrar con su contraseña.
        </>
      ),
      confirmLabel: "Cerrar sesiones",
      onConfirm: () =>
        runOnRow(member.id, () => staffApi.revokeSessions(member.id), {
          action: "revocar-sesiones-staff",
          doneTitle: "Sesiones cerradas",
          doneDetail: staffFullName(member),
          failedTitle: "No se pudieron cerrar las sesiones",
        }),
    });
  }

  function askDelete(member: StaffResponse) {
    setConfirmation({
      tone: "danger",
      icon: Trash2,
      title: "Eliminar colaborador",
      description: (
        <>
          Se quitará del directorio a <strong className="font-semibold text-ink">{staffFullName(member)}</strong>. Sus
          tickets, correos e historial se conservan; ya no podrá iniciar sesión.
        </>
      ),
      confirmLabel: "Eliminar",
      onConfirm: () =>
        runOnRow(member.id, () => staffApi.remove(member.id), {
          action: "eliminar-staff",
          doneTitle: "Colaborador eliminado",
          doneDetail: staffFullName(member),
          failedTitle: "No se pudo eliminar el colaborador",
        }),
    });
  }

  return { busyId, askBulkRevokeSessions, askBulkDeactivate, askDeactivate, askActivate, askRevokeSessions, askDelete };
}
