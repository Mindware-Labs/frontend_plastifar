import { useState } from "react";
import { staffApi } from "../../../api/staff";
import { useReceipts } from "../../../context/useReceipts";
import { OVERRIDE_RECEIPT_TITLES, type PermissionOverride } from "./effectivePermissionsModel";

/** Excepciones individuales de permisos: aplica la elegida, recarga la ficha y avisa del resultado. */
export function usePermissionOverrides(staffId: number, onReload?: () => Promise<unknown> | void) {
  const receipts = useReceipts();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function override(permissionKey: string, action: PermissionOverride) {
    setActionError(null);
    setBusyKey(permissionKey);
    try {
      await staffApi.overridePermission(staffId, permissionKey, action);
      if (onReload) {
        await onReload();
      }
      receipts.done({ action: "permiso-colaborador", title: OVERRIDE_RECEIPT_TITLES[action], detail: permissionKey });
    } catch {
      setActionError("No se pudo actualizar la personalización del permiso. Intenta de nuevo.");
      receipts.failed({ action: "permiso-colaborador", title: "No se pudo actualizar el permiso", detail: permissionKey });
    } finally {
      setBusyKey(null);
    }
  }

  return { busyKey, actionError, override };
}
