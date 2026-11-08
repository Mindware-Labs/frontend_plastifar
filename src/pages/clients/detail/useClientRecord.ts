import { useEffect, useEffectEvent, useState } from "react";
import { ApiError } from "../../../api/client";
import { clientsApi } from "../../../api/clients";
import type { Client, Contact } from "../../../types/clients";

/** Ficha del cliente con la vista previa de contactos; se carga al cambiar el id de la ruta. */
export function useClientRecord(id: string | undefined) {
  const clientId = Number(id);
  const [client, setClient] = useState<Client | null>(null);
  const [previewContacts, setPreviewContacts] = useState<Contact[]>([]);
  const [error, setError] = useState<string | null>(null);

  function reload() {
    return clientsApi.get(clientId).then(({ client: loaded, contacts }) => {
      setClient(loaded);
      setPreviewContacts(contacts ?? []);
    });
  }

  function loadRecord() {
    setError(null);
    return reload().catch((err) => {
      setError(err instanceof ApiError ? err.message : "No se pudo cargar la ficha del cliente");
    });
  }

  /** Relee la ficha tras tocar contactos; si falla, lo avisa sin perder lo que ya se ve. */
  function reloadAfterChange() {
    return reload().catch((err) => {
      setError(err instanceof ApiError ? err.message : "No se pudo actualizar la ficha del cliente");
    });
  }

  const loadForId = useEffectEvent(() => void loadRecord());
  useEffect(() => {
    if (!id) return;
    loadForId();
  }, [id]);

  return { clientId, client, setClient, previewContacts, error, setError, loadRecord, reloadAfterChange };
}
