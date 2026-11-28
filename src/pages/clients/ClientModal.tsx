import type React from "react";
import { SubmitValidationButton } from "../../components/app/SubmitValidationButton";
import { FormErrorNotice } from "../../components/ui/FormErrorNotice";
import { FormModalFooter } from "../../components/ui/FormModalFooter";
import { Modal } from "../../components/ui/Modal";
import { useModalAnimation } from "../../hooks/useModalAnimation";
import { focusFormField } from "../../lib/validationItems";
import type { Client } from "../../types/clients";
import { ClientContactSection } from "./form/ClientContactSection";
import { ClientIdentitySection } from "./form/ClientIdentitySection";
import { ClientInternalSection } from "./form/ClientInternalSection";
import { useClientForm } from "./form/useClientForm";
import { useClientSave } from "./form/useClientSave";

interface ClientModalProps {
  client?: Client;
  onClose: () => void;
  onSaved: (client: Client) => void;
}

/** Alta y edición de clientes; avisa de fichas parecidas sin impedir guardar. */
export function ClientModal({ client, onClose, onSaved }: ClientModalProps) {
  const isEdit = client !== undefined;
  const { isExiting, requestClose } = useModalAnimation();
  const { control, register, handleSubmit, setError, setFocus, errors, isSubmitting, stateOf, missing, similarClients, notesLength } =
    useClientForm(client);
  const { formError, submit } = useClientSave({ client, setError, setFocus, onSaved, requestClose });

  function handleKeyDown(event: React.KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      void handleSubmit(submit)();
    }
  }

  const sectionProps = { control, register, errors, stateOf };

  return (
    <Modal
      maxWidth="max-w-xl"
      eyebrow={isEdit ? `Cliente #${client.id} · ${client.code}` : "Código asignado automáticamente"}
      title={isEdit ? `Editar ${client.name}` : "Nuevo cliente"}
      description={
        isEdit
          ? "Actualiza los datos fiscales, comerciales o de contacto."
          : "El código se asignará de forma automática al guardar."
      }
      onClose={onClose}
      touchFields
      isExiting={isExiting}
      onRequestClose={requestClose}
      footer={
        <FormModalFooter
          formId="client-form"
          isEdit={isEdit}
          createLabel="Crear cliente"
          isSubmitting={isSubmitting}
          onCancel={requestClose}
          size="sm"
          submit={
            <SubmitValidationButton
              formId="client-form"
              ready={missing.length === 0}
              busy={isSubmitting}
              missingItems={missing}
              onFocusField={focusFormField}
              hintText="Para guardar el cliente, completa lo siguiente:"
            >
              {isEdit ? "Guardar cambios" : "Crear cliente"}
            </SubmitValidationButton>
          }
        />
      }
    >
      <form
        id="client-form"
        onSubmit={handleSubmit(submit)}
        onKeyDown={handleKeyDown}
        noValidate
        className="flex flex-col gap-3 text-left"
      >
        {formError && <FormErrorNotice message={formError} />}

        <ClientIdentitySection {...sectionProps} similarClients={similarClients} isEdit={isEdit} />
        <ClientContactSection {...sectionProps} />
        <ClientInternalSection register={register} errors={errors} notesLength={notesLength} isEdit={isEdit} />
      </form>
    </Modal>
  );
}
