import { useState } from "react";
import { ApiError } from "../../../api/client";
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
    } catch (err) {
      // 400 (falta el permiso de lectura del que depende) y 403 (no puedes
      // conceder lo que tú no tienes) traen un motivo concreto del servidor;
      // un mensaje genérico escondería qué hay que corregir.
      const message =
        err instanceof ApiError
          ? err.message
          : "No se pudo actualizar la personalización del permiso. Intenta de nuevo.";
      setActionError(message);
      receipts.failed({ action: "permiso-colaborador", title: "No se pudo actualizar el permiso", detail: message });
    } finally {
      setBusyKey(null);
    }
  }

  return { busyKey, actionError, override };
}
