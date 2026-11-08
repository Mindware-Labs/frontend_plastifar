import { useState } from "react";
import type { UseFormSetError, UseFormSetFocus } from "react-hook-form";
import { ApiError } from "../../../api/client";
import { clientsApi } from "../../../api/clients";
import { fieldForServerError } from "../../../lib/serverFieldErrors";
import type { Client } from "../../../types/clients";
import { CLIENT_FIELD_RULES, toSaveClientRequest, type ClientFormValues } from "./clientFormModel";

interface UseClientSaveOptions {
  client?: Client;
  setError: UseFormSetError<ClientFormValues>;
  setFocus: UseFormSetFocus<ClientFormValues>;
  onSaved: (client: Client) => void;
  requestClose: () => void;
}

/** Crea o actualiza el cliente; un error del servidor sobre un campo se marca en ese campo. */
export function useClientSave({ client, setError, setFocus, onSaved, requestClose }: UseClientSaveOptions) {
  const [formError, setFormError] = useState<string | null>(null);

  async function submit(values: ClientFormValues) {
    setFormError(null);
    const request = toSaveClientRequest(values, client);

    try {
      const saved = client ? await clientsApi.update(client.id, request) : await clientsApi.create(request);
      onSaved(saved);
      requestClose();
    } catch (err) {
      const field = fieldForServerError(err, CLIENT_FIELD_RULES);
      if (field) {
        setError(field.field, { message: field.message });
        setFocus(field.field);
        return;
      }

      const fallback = client ? "No se pudo guardar el cliente" : "No se pudo crear el cliente";
      setFormError(err instanceof ApiError ? err.message : fallback);
    }
  }

  return { formError, submit };
}
