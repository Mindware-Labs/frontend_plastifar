import { useEffect, useState } from "react";
import type { UseFormGetValues, UseFormSetValue } from "react-hook-form";
import { clientsApi } from "../../../api/clients";
import type { TicketContactOption, TicketCreateOptionsResponse } from "../../../types/api";
import { contactToSelect, toContactOption, type CreateTicketValues } from "./createTicketModel";

const NO_CONTACTS: TicketContactOption[] = [];

interface UseClientContactOptionsOptions {
  catalogs: TicketCreateOptionsResponse | null;
  selectedClientId: string | undefined;
  getValues: UseFormGetValues<CreateTicketValues>;
  setValue: UseFormSetValue<CreateTicketValues>;
}

/**
 * Contactos del cliente elegido: los del catálogo o, si allí no vienen, los de su ficha.
 * Si el contacto elegido no es de ese cliente, se propone el principal (o el primero).
 */
export function useClientContactOptions({ catalogs, selectedClientId, getValues, setValue }: UseClientContactOptionsOptions) {
  const selectedClient = catalogs?.clients.find((c) => String(c.id) === selectedClientId);
  const catalogContacts = selectedClient?.contacts ?? NO_CONTACTS;
  const [fetchedContacts, setFetchedContacts] = useState<TicketContactOption[]>([]);

  // Sin cliente, o si el catálogo ya trae sus contactos, lo traído de la ficha deja de valer.
  const fetchKey = `${selectedClientId ?? ""}|${catalogContacts.length}`;
  const [resetFor, setResetFor] = useState(fetchKey);
  if (resetFor !== fetchKey) {
    setResetFor(fetchKey);
    if (!selectedClientId || catalogContacts.length > 0) setFetchedContacts([]);
  }

  useEffect(() => {
    if (!selectedClientId || catalogContacts.length > 0) return;
    let cancelled = false;
    clientsApi
      .get(Number(selectedClientId))
      .then(({ contacts }) => {
        if (!cancelled) setFetchedContacts(contacts.map(toContactOption));
      })
      .catch(() => {
        if (!cancelled) setFetchedContacts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedClientId, catalogContacts.length]);

  const contactOptions = catalogContacts.length > 0 ? catalogContacts : fetchedContacts;

  useEffect(() => {
    if (selectedClient && contactOptions.length > 0) {
      const next = contactToSelect(contactOptions, getValues("contactId"));
      if (next !== null) setValue("contactId", next);
    } else if (!selectedClientId) {
      setValue("contactId", "");
    }
  }, [selectedClientId, selectedClient, contactOptions, setValue, getValues]);

  return contactOptions;
}
