import type React from "react";
import { SubmitValidationButton } from "../../components/app/SubmitValidationButton";
import { Alert } from "../../components/ui/Alert";
import { FormErrorNotice } from "../../components/ui/FormErrorNotice";
import { CheckboxField } from "../../components/ui/Field";
import { FormDivider } from "../../components/ui/FormDivider";
import { FormModalFooter } from "../../components/ui/FormModalFooter";
import { Modal } from "../../components/ui/Modal";
import { useAuth } from "../../context/useAuth";
import { useModalAnimation } from "../../hooks/useModalAnimation";
import { focusFormField } from "../../lib/validationItems";
import type { DepartmentResponse, StaffResponse } from "../../types/api";
import { StaffIdentitySection } from "./form/StaffIdentitySection";
import { StaffOrganizationSection } from "./form/StaffOrganizationSection";
import { useStaffForm } from "./form/useStaffForm";
import { useStaffRoles } from "./form/useStaffRoles";
import { useStaffSave } from "./form/useStaffSave";
import { StaffSalesRepClientModal } from "./StaffSalesRepClientModal";

interface StaffModalProps {
  departments: DepartmentResponse[];
  /** Presente = edición; ausente = alta. */
  staff?: StaffResponse;
  onClose: () => void;
  onSaved: (staff: StaffResponse) => void;
}

/** Alta y edición de personal con diseño y validación siguiendo el estándar de ClientModal. */
export function StaffModal({ departments, staff, onClose, onSaved }: StaffModalProps) {
  const { user } = useAuth();
  const { isExiting, requestClose } = useModalAnimation();
  const isEdit = staff !== undefined;
  const isSelf = isEdit && staff.id === user?.staffId;

  const { roles, loadingRoles } = useStaffRoles();
  const { register, control, handleSubmit, setError, setFocus, errors, isSubmitting, stateOf, missing } = useStaffForm(staff);
  const { formError, submit, clientPrompt } = useStaffSave({ staff, setError, setFocus, onSaved, requestClose });

  function handleKeyDown(event: React.KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      void handleSubmit(submit)();
    }
  }

  return (
    <>
      <Modal
        maxWidth="max-w-xl"
        eyebrow={isEdit ? `Colaborador #${staff.id}` : "Alta interna de personal"}
        title={isEdit ? `Editar ${staff.firstName} ${staff.lastName}` : "Nuevo colaborador"}
        description={
          isEdit
            ? "Actualiza los datos personales, adscripción departamental o rol asignado."
            : "Completa los datos de acceso, departamento y rol del colaborador."
        }
        onClose={onClose}
        isExiting={isExiting}
        onRequestClose={requestClose}
        touchFields
        footer={
          <FormModalFooter
            formId="staff-form"
            isEdit={isEdit}
            createLabel="Crear colaborador"
            isSubmitting={isSubmitting}
            onCancel={requestClose}
            size="sm"
            submit={
              <SubmitValidationButton
                formId="staff-form"
                ready={missing.length === 0}
                busy={isSubmitting}
                missingItems={missing}
                onFocusField={focusFormField}
                hintText={
                  isEdit
                    ? "Para guardar los cambios del colaborador, completa lo siguiente:"
                    : "Para registrar el colaborador, completa lo siguiente:"
                }
              >
                {isEdit ? "Guardar cambios" : "Crear colaborador"}
              </SubmitValidationButton>
            }
          />
        }
      >
        <form
          id="staff-form"
          onSubmit={handleSubmit(submit)}
          onKeyDown={handleKeyDown}
          noValidate
          className="flex flex-col gap-3 text-left"
        >
          {formError && <FormErrorNotice message={formError} />}

          <StaffIdentitySection register={register} errors={errors} stateOf={stateOf} isEdit={isEdit} />

          <StaffOrganizationSection
            control={control}
            register={register}
            errors={errors}
            stateOf={stateOf}
            departments={departments}
            roles={roles}
            loadingRoles={loadingRoles}
            isSelf={isSelf}
          />

          {isEdit && (
            <>
              <FormDivider title="Estado" />
              <CheckboxField
                label="Colaborador activo"
                description="Si se desmarca, la persona deja de poder iniciar sesión."
                disabled={isSelf}
                {...register("isActive")}
              />
            </>
          )}

          {isSelf && (
            <Alert variant="info">Estás editando tu propio usuario: no puedes desactivarte a ti mismo.</Alert>
          )}
        </form>
      </Modal>

      {clientPrompt && (
        <StaffSalesRepClientModal staffName={clientPrompt.staffName} onClose={clientPrompt.cancel} onConfirm={clientPrompt.confirm} />
      )}
    </>
  );
}
