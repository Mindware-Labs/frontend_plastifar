import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ApiError } from "../../api/client";
import { ticketsApi } from "../../api/tickets";
import { SlaPolicyField } from "../../components/app/SlaPolicyField";
import { SubmitValidationButton } from "../../components/app/SubmitValidationButton";
import { TicketProductsField, type TicketProductDraft } from "../../components/app/TicketProductsField";
import { Button } from "../../components/ui/Button";
import { TextField, type FieldState } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { ShortcutHint } from "../../components/ui/ShortcutHint";
import { FormErrorNotice } from "../../components/ui/FormErrorNotice";
import { useAuth } from "../../context/useAuth";
import { useModalAnimation } from "../../hooks/useModalAnimation";
import { useActiveSlaPolicies } from "../../lib/useActiveSlaPolicies";
import { focusFormField } from "../../lib/validationItems";
import type { TicketSummaryResponse } from "../../types/api";
import { CreateTicketClassification } from "./create/CreateTicketClassification";
import { CreateTicketClientFields } from "./create/CreateTicketClientFields";
import { CreateTicketMessageFields } from "./create/CreateTicketMessageFields";
import {
  buildCreateTicketRequest,
  CREATE_TICKET_SLA_ID,
  createTicketDefaults,
  assignmentConflict,
  createTicketMissing,
  createTicketSchema,
  reflowPlainText,
  type CreateTicketValues,
} from "./create/createTicketModel";
import { CreateTicketDivider, EmailReferenceBanner } from "./create/createTicketParts";
import { useClientContactOptions } from "./create/useClientContactOptions";
import { useCreateTicketCatalogs } from "./create/useCreateTicketCatalogs";
import { useTicketRoutingDefaults } from "./create/useTicketRoutingDefaults";

export interface CreateTicketModalProps {
  onClose: () => void;
  onCreated: (ticket: TicketSummaryResponse) => void;
  emailId?: number;
  initialSubject?: string;
  initialMessage?: string;
  /** Correo del cliente en el hilo: remitente si entró; destinatario si salió Plastifar primero. */
  senderEmail?: string;
  senderName?: string;
  emailDirection?: "inbound" | "outbound";
  initialAssignedStaffId?: number | null;
}

const FORM_ID = "create-ticket-form";

/** Alta manual de ticket o desde un correo de la bandeja, que queda vinculado. */
export function CreateTicketModal({
  onClose,
  onCreated,
  emailId,
  initialSubject,
  initialMessage,
  senderEmail,
  senderName,
  emailDirection = "inbound",
  initialAssignedStaffId,
}: CreateTicketModalProps) {
  const { user } = useAuth();
  const currentStaffId = user?.staffId ?? 0;
  const [toastError, setToastError] = useState<string | null>(null);
  const [ticketProducts, setTicketProducts] = useState<TicketProductDraft[]>([]);
  const [createAttachments, setCreateAttachments] = useState<File[]>([]);
  const { isExiting, requestClose } = useModalAnimation();
  const { catalogs, loadingCatalogs, departmentTree } = useCreateTicketCatalogs(setToastError);

  const normalizedInitialMessage = useMemo(() => (initialMessage ? reflowPlainText(initialMessage) : ""), [initialMessage]);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, touchedFields, isSubmitting },
  } = useForm<CreateTicketValues>({
    resolver: zodResolver(createTicketSchema),
    mode: "onTouched",
    defaultValues: createTicketDefaults({ initialSubject, initialAssignedStaffId, initialMessage: normalizedInitialMessage }),
  });

  const { policies: slaPolicies, loading: slaPoliciesLoading } = useActiveSlaPolicies("Ticket");
  const ticketPolicies = useMemo(() => slaPolicies ?? [], [slaPolicies]);

  const selectedClientId = useWatch({ control, name: "clientId" });
  const selectedTopicId = useWatch({ control, name: "topicId" });
  const selectedDepartmentId = useWatch({ control, name: "departmentId" });
  const selectedStaffId = useWatch({ control, name: "assignedStaffId" });
  const currentSubject = useWatch({ control, name: "subject" }) || "";
  const currentSlaPolicyId = useWatch({ control, name: "slaPolicyId" }) || "";
  const currentMessage = useWatch({ control, name: "initialMessage" }) || "";

  const contactOptions = useClientContactOptions({ catalogs, selectedClientId, getValues, setValue });
  useTicketRoutingDefaults({
    slaPolicies,
    topic: catalogs?.topics.find((t) => String(t.id) === selectedTopicId),
    getValues,
    setValue,
  });

  const assignmentProblem = useMemo(
    () => assignmentConflict(catalogs?.assignableStaff ?? [], catalogs?.departments ?? [], selectedDepartmentId, selectedStaffId),
    [catalogs, selectedDepartmentId, selectedStaffId],
  );
  const missing = useMemo(
    () => createTicketMissing(currentSubject, currentSlaPolicyId, assignmentProblem),
    [currentSubject, currentSlaPolicyId, assignmentProblem],
  );
  const ready = missing.length === 0 && !loadingCatalogs;

  function stateOf(field: keyof CreateTicketValues): FieldState {
    if (errors[field]) return "error";
    return touchedFields[field] ? "valid" : "idle";
  }

  /** Al editar cualquier campo se descarta el aviso de error. */
  function dismissError() {
    if (toastError) setToastError(null);
  }

  async function onSubmit(values: CreateTicketValues) {
    setToastError(null);
    try {
      const created = await ticketsApi.create(
        buildCreateTicketRequest(values, { productIds: ticketProducts.map((p) => p.productId), emailId }),
        createAttachments.length > 0 ? createAttachments : undefined,
      );
      onCreated(created);
      requestClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setToastError(err.message);
      } else if (err instanceof Error) {
        setToastError(err.message);
      } else {
        setToastError("Ocurrió un error inesperado al crear el ticket.");
      }
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      if (!ready) {
        if (missing.length > 0) setToastError(missing.map((m) => m.label).join(". "));
        return;
      }
      void handleSubmit(onSubmit)();
    }
  }

  const sectionProps = { control, errors, stateOf, catalogs, loadingCatalogs };

  return (
    <>
      <Modal
        touchFields
        maxWidth="max-w-2xl"
        eyebrow={emailId ? "Bandeja · Nuevo ticket" : "Tickets · Alta manual"}
        title="Crear ticket"
        description={emailId ? "Quedará vinculado a esta conversación." : undefined}
        onClose={onClose}
        isExiting={isExiting}
        onRequestClose={requestClose}
        footer={
          <div className="flex w-full items-center justify-between gap-3">
            <ShortcutHint action="para crear" />
            <div className="flex items-center gap-2 ml-auto">
              <Button type="button" variant="secondary" size="sm" onClick={requestClose} disabled={isSubmitting}>
                Cancelar
              </Button>
              <SubmitValidationButton
                formId={FORM_ID}
                ready={ready}
                busy={isSubmitting || loadingCatalogs}
                missingItems={missing}
                onFocusField={(id) => {
                  if (id === CREATE_TICKET_SLA_ID) {
                    document.getElementById(CREATE_TICKET_SLA_ID)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
                    return;
                  }
                  focusFormField(id);
                }}
                hintText="Para crear el ticket, completa lo siguiente:"
                blockTitle="No se puede crear"
              >
                {isSubmitting ? "Creando ticket…" : "Crear ticket"}
              </SubmitValidationButton>
            </div>
          </div>
        }
      >
        <form
          id={FORM_ID}
          onSubmit={handleSubmit(onSubmit)}
          onKeyDown={handleKeyDown}
          noValidate
          className="flex flex-col gap-3 text-left"
        >
          {toastError && <FormErrorNotice message={toastError} onDismiss={() => setToastError(null)} />}
          {emailId && <EmailReferenceBanner direction={emailDirection} senderName={senderName} senderEmail={senderEmail} />}

          <CreateTicketDivider title="Información general" />

          <TextField
            size="sm"
            id="ticket-subject"
            label="Asunto"
            required
            maxLength={200}
            placeholder="Ej. Solicitud de cotización de empaques biodegradables…"
            state={stateOf("subject")}
            error={errors.subject?.message}
            {...register("subject", { onChange: dismissError })}
          />

          <CreateTicketClassification
            {...sectionProps}
            departmentTree={departmentTree}
            currentStaffId={currentStaffId}
            assignmentProblem={assignmentProblem}
            onEdit={dismissError}
          />

          <CreateTicketDivider title="Productos relacionados" aside="Opcional" />

          <TicketProductsField value={ticketProducts} onChange={setTicketProducts} />

          <div id={CREATE_TICKET_SLA_ID}>
            <Controller
              name="slaPolicyId"
              control={control}
              render={({ field }) => (
                <SlaPolicyField
                  embeddedSection
                  sectionBorder
                  required
                  policies={ticketPolicies}
                  loading={slaPoliciesLoading}
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.slaPolicyId?.message}
                  state={stateOf("slaPolicyId")}
                />
              )}
            />
          </div>

          <CreateTicketClientFields
            {...sectionProps}
            hasClient={Boolean(selectedClientId)}
            contactOptions={contactOptions}
            onClearClient={() => {
              setValue("clientId", "");
              setValue("contactId", "");
            }}
          />

          <CreateTicketMessageFields
            register={register}
            fromEmail={Boolean(emailId)}
            message={currentMessage}
            originalMessage={normalizedInitialMessage}
            onRestoreMessage={() =>
              setValue("initialMessage", normalizedInitialMessage, { shouldValidate: true, shouldDirty: true })
            }
            attachments={createAttachments}
            onAttachmentsChange={setCreateAttachments}
            onReportError={setToastError}
          />
        </form>
      </Modal>
    </>
  );
}
