import { useReceipts } from "../../../context/useReceipts";
import type { Client, Contact } from "../../../types/clients";
import { ClientModal } from "../ClientModal";
import { ContactModal } from "../ContactModal";
import { contactFullName } from "./clientDetailModel";

/** Contacto en edición: «nuevo» para darlo de alta. */
export type ContactDialog = "nuevo" | Contact | null;

interface ClientEditDialogsProps {
  client: Client;
  editingClient: boolean;
  onCloseClient: () => void;
  onClientSaved: (client: Client) => void;
  contactDialog: ContactDialog;
  /** El primero se marca principal de entrada. */
  isFirstContact: boolean;
  onCloseContact: () => void;
  onContactSaved: () => void;
}

/** Diálogos para editar la ficha y para crear o editar un contacto, con su aviso al guardar. */
export function ClientEditDialogs({
  client,
  editingClient,
  onCloseClient,
  onClientSaved,
  contactDialog,
  isFirstContact,
  onCloseContact,
  onContactSaved,
}: ClientEditDialogsProps) {
  const receipts = useReceipts();

  return (
    <>
      {editingClient && (
        <ClientModal
          client={client}
          onClose={onCloseClient}
          onSaved={(updated) => {
            onClientSaved(updated);
            receipts.done({ action: "editar-cliente", title: "Cliente actualizado", detail: `${updated.name} (${updated.code})` });
          }}
        />
      )}

      {contactDialog !== null && (
        <ContactModal
          clientId={client.id}
          contact={contactDialog === "nuevo" ? undefined : contactDialog}
          isFirst={isFirstContact}
          onClose={onCloseContact}
          onSaved={(savedContact) => {
            const isEdit = contactDialog !== "nuevo";
            receipts.done({
              action: isEdit ? "editar-contacto" : "crear-contacto",
              title: isEdit ? "Contacto actualizado" : "Contacto agregado exitosamente",
              detail: contactFullName(savedContact),
            });
            onContactSaved();
          }}
        />
      )}
    </>
  );
}
