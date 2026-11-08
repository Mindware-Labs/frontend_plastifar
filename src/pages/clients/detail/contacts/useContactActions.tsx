import { Ban, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { ApiError } from "../../../../api/client";
import { clientsApi } from "../../../../api/clients";
import type { ConfirmDialogProps } from "../../../../components/ui/ConfirmDialog";
import { useReceipts } from "../../../../context/useReceipts";
import type { Contact } from "../../../../types/clients";
import { contactFullName, toggleContactRequest } from "../clientDetailModel";

interface UseContactActionsOptions {
  /** Relee contactos y ficha tras cada cambio. */
  refreshAfterChange: () => Promise<void>;
  setError: (error: string | null) => void;
}

/** Marcar principal y desactivar o reactivar contactos, con la confirmación y el contacto ocupado. */
export function useContactActions({ refreshAfterChange, setError }: UseContactActionsOptions) {
  const receipts = useReceipts();
  const [busyContactId, setBusyContactId] = useState<number | null>(null);
  const [confirmation, setConfirmation] = useState<Omit<ConfirmDialogProps, "onClose"> | null>(null);

  async function makePrimary(contact: Contact) {
    setBusyContactId(contact.id);
    setError(null);
    try {
      await clientsApi.contacts.makePrimary(contact.id);
      receipts.done({
        action: "contacto-principal",
        title: "Contacto principal actualizado",
        detail: `${contactFullName(contact)} es ahora el contacto principal`,
      });
      await refreshAfterChange();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "No se pudo marcar como principal";
      setError(msg);
      receipts.failed({ action: "contacto-principal", title: "No se pudo cambiar el contacto principal", detail: msg });
    } finally {
      setBusyContactId(null);
    }
  }

  async function toggleActive(contact: Contact) {
    setBusyContactId(contact.id);
    try {
      await clientsApi.contacts.update(contact.id, toggleContactRequest(contact));
      receipts.done({
        action: "toggle-contacto",
        title: contact.isActive ? "Contacto desactivado" : "Contacto reactivado",
        detail: contactFullName(contact),
      });
      await refreshAfterChange();
    } catch (err) {
      receipts.failed({
        action: "toggle-contacto",
        title: contact.isActive ? "No se pudo desactivar el contacto" : "No se pudo reactivar el contacto",
        detail: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusyContactId(null);
    }
  }

  function askToggleContact(contact: Contact) {
    const willDeactivate = contact.isActive;
    setConfirmation({
      tone: "warn",
      icon: willDeactivate ? Ban : CheckCircle2,
      title: willDeactivate ? "Desactivar contacto" : "Reactivar contacto",
      description: (
        <>
          <strong className="font-semibold text-ink">
            {contact.firstName} {contact.lastName}
          </strong>{" "}
          {willDeactivate
            ? "deja de ofrecerse al abrir o asignar un ticket de este cliente."
            : "vuelve a estar disponible para este cliente."}
        </>
      ),
      confirmLabel: willDeactivate ? "Desactivar" : "Reactivar",
      onConfirm: () => toggleActive(contact),
    });
  }

  return { busyContactId, confirmation, closeConfirmation: () => setConfirmation(null), makePrimary, askToggleContact };
}
