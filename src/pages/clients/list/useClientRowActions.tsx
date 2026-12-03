import { Ban, CheckCircle2, Trash2 } from "lucide-react";
import { clientsApi } from "../../../api/clients";
import { useReceipts } from "../../../context/useReceipts";
import type { ConfirmRequest } from "../../../hooks/useCatalogActions";
import type { Client } from "../../../types/clients";

interface UseClientRowActionsOptions {
  /** Abre la confirmación marcando la fila mientras la acción está en vuelo. */
  confirm: (id: number, request: ConfirmRequest) => void;
  refresh: () => void;
}

/** Desactivar o reactivar y eliminar un cliente, siempre con confirmación y recibo. */
export function useClientRowActions({ confirm, refresh }: UseClientRowActionsOptions) {
  const receipts = useReceipts();

  function askToggle(client: Client) {
    const willDeactivate = client.isActive;
    confirm(client.id, {
      tone: "warn",
      icon: willDeactivate ? Ban : CheckCircle2,
      title: willDeactivate ? "Desactivar cliente" : "Reactivar cliente",
      description: willDeactivate ? (
        <>
          <strong className="font-semibold text-ink">{client.name}</strong> deja de poder recibir tickets nuevos. Su
          historial se conserva.
        </>
      ) : (
        <>
          <strong className="font-semibold text-ink">{client.name}</strong> vuelve a poder recibir tickets nuevos.
        </>
      ),
      confirmLabel: willDeactivate ? "Desactivar" : "Reactivar",
      onConfirm: async () => {
        try {
          if (client.isActive) {
            await clientsApi.deactivate(client.id);
            receipts.done({
              action: "desactivar-cliente",
              title: "Cliente desactivado",
              detail: `${client.name} ya no recibirá tickets nuevos`,
            });
          } else {
            await clientsApi.activate(client.id);
            receipts.done({
              action: "reactivar-cliente",
              title: "Cliente reactivado",
              detail: `${client.name} habilitado nuevamente`,
            });
          }
        } catch (err) {
          receipts.failed({
            action: "toggle-cliente",
            title: client.isActive ? "No se pudo desactivar el cliente" : "No se pudo reactivar el cliente",
            detail: err instanceof Error ? err.message : undefined,
          });
        }
        refresh();
      },
    });
  }

  /** RF-C4: el servidor rechaza con 409 si tiene tickets abiertos; sus contactos se eliminan con él. */
  function askDelete(client: Client) {
    confirm(client.id, {
      tone: "danger",
      icon: Trash2,
      title: "Eliminar cliente",
      description: (
        <>
          Se quitará del directorio a <strong className="font-semibold text-ink">{client.name}</strong>. Tickets e
          historial vinculados se conservan; el código quedará libre para un cliente nuevo.
        </>
      ),
      confirmLabel: "Eliminar",
      onConfirm: async () => {
        try {
          await clientsApi.remove(client.id);
          receipts.done({ action: "eliminar-cliente", title: "Cliente eliminado", detail: `${client.name} (${client.code})` });
          refresh();
        } catch (err) {
          receipts.failed({
            action: "eliminar-cliente",
            title: "No se pudo eliminar el cliente",
            detail: err instanceof Error ? err.message : undefined,
          });
        }
      },
    });
  }

  return { askToggle, askDelete };
}
