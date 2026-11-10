import { useEffect, useState } from "react";
import { fetchAllPages } from "../../../api/paging";
import type { UseFormGetValues, UseFormSetValue } from "react-hook-form";
import { clientsApi } from "../../../api/clients";
import { tasksApi } from "../../../api/tasks";
import type { Contact } from "../../../types/clients";
import type { TaskDetail } from "../../../types/tasks";
import type { TaskFormValues } from "../taskSchema";
import { placeholderContact, suggestedContact } from "./taskFormModel";

/** Contactos activos por cliente, compartidos entre aperturas del formulario para responder al instante. */
const contactsCache = new Map<number, Contact[]>();

function cachedContacts(clientId: string): Contact[] | undefined {
  const num = Number(clientId);
  return Number.isFinite(num) && num > 0 ? contactsCache.get(num) : undefined;
}

interface UseTaskContactsOptions {
  task?: TaskDetail;
  isEdit: boolean;
  /** Remitente del correo de origen, si la tarea nace de uno. */
  senderEmail?: string | null;
  clientId: string;
  getValues: UseFormGetValues<TaskFormValues>;
  setValue: UseFormSetValue<TaskFormValues>;
}

/** Contactos del cliente elegido; si nadie eligió contacto, propone el principal o el único. */
export function useTaskContacts({ task, isEdit, senderEmail, clientId, getValues, setValue }: UseTaskContactsOptions) {
  const [contacts, setContacts] = useState<Contact[]>(() => {
    const placeholder = task ? placeholderContact(task) : null;
    if (placeholder) return [placeholder];
    if (task?.clientId && contactsCache.has(task.clientId)) return contactsCache.get(task.clientId)!;
    return [];
  });
  const [contactTouched, setContactTouched] = useState(isEdit);

  // Desde un correo, el remitente conocido fija cliente y contacto.
  useEffect(() => {
    if (!senderEmail || isEdit) return;
    let cancelled = false;
    tasksApi
      .senderMatch(senderEmail)
      .then((match) => {
        if (cancelled || match.clientId == null) return;
        setValue("clientId", String(match.clientId));
        if (match.contactId != null) setValue("contactId", String(match.contactId));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [isEdit, senderEmail, setValue]);

  // Al cambiar de cliente se muestran al instante sus contactos en caché, o ninguno si se quitó el cliente.
  const [syncedClientId, setSyncedClientId] = useState<string | null>(null);
  if (syncedClientId !== clientId) {
    setSyncedClientId(clientId);
    const cached = cachedContacts(clientId);
    if (clientId === "") setContacts([]);
    else if (cached) setContacts(cached);
  }

  useEffect(() => {
    if (clientId === "") return;
    const numClientId = Number(clientId);
    if (!Number.isFinite(numClientId) || numClientId <= 0) return;

    const cached = contactsCache.get(numClientId);
    if (cached && !contactTouched && getValues("contactId") === "") {
      const suggested = suggestedContact(cached);
      if (suggested) setValue("contactId", String(suggested.id), { shouldValidate: true });
    }

    let cancelled = false;
    fetchAllPages((page, pageSize) => clientsApi.contacts.list(numClientId, { page, pageSize, status: "activos" }))
      .then((items) => {
        if (cancelled) return;
        contactsCache.set(numClientId, items);
        setContacts(items);
        if (contactTouched || getValues("contactId") !== "") return;
        const suggested = suggestedContact(items);
        if (suggested) setValue("contactId", String(suggested.id), { shouldValidate: true });
      })
      .catch(() => {
        if (!cancelled && !contactsCache.has(numClientId)) setContacts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [clientId, contactTouched, getValues, setValue]);

  /** Tras elegir otro cliente: vuelve a proponer contacto y, si está en caché, lo deja elegido ya. */
  function selectClient(value: string) {
    setContactTouched(false);
    const num = Number(value);
    const cached = num ? contactsCache.get(num) : undefined;
    if (cached) {
      setContacts(cached);
      const primary = suggestedContact(cached);
      setValue("contactId", primary ? String(primary.id) : "");
    } else {
      setValue("contactId", "");
    }
  }

  return { contacts, selectClient, markContactTouched: () => setContactTouched(true) };
}
