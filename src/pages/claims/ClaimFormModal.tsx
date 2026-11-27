import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useSubmitHotkey } from "../../hooks/useSubmitHotkey";
import { HOTKEYS } from "../../lib/hotkeys";
import { useForm, useWatch } from "react-hook-form";
import { ApiError } from "../../api/client";
import { EnterpriseFormSaveDraftConfirmModal } from "../../components/app/EnterpriseFormSaveDraftConfirmModal";
import { useEnterpriseFormDraft } from "../../components/app/useEnterpriseFormDraft";
import { useEnterpriseFormExit } from "../../components/app/useEnterpriseFormExit";
import { FormErrorNotice } from "../../components/ui/FormErrorNotice";
import type { FieldState } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { useReceipts } from "../../context/useReceipts";
import { usePermissions } from "../../hooks/usePermissions";
import { CLAIM_FORM_CONTROL } from "../../lib/claims";
import { shouldPromptEnterpriseFormHostClose } from "../../lib/enterpriseFormHostClose";
import { clearEnterpriseFormDraft, enterpriseFormDraftKey } from "../../lib/enterpriseFormDrafts";
import type { TicketProductResponse } from "../../types/api";
import { topicRequiresOther, type ClaimDetail, type CustomerClaim } from "../../types/claims";
import { ClaimDescriptionStep } from "./form/ClaimDescriptionStep";
import { ClaimDetailsStep } from "./form/ClaimDetailsStep";
import { ClaimClosePrompt, ClaimFormFooter, ClaimInlineHeader } from "./form/ClaimFormChrome";
import { ClaimStepper } from "./form/claimFormParts";
import {
  buildClaimDefaultValues,
  buildClaimRequest,
  hasAnyPrice,
  reasonOtherError,
  type ClaimInitialData,
} from "./form/claimFormValues";
import { ClaimProductsStep } from "./form/ClaimProductsStep";
import { ClaimQualityStep } from "./form/ClaimQualityStep";
import { claimFormSchema, type ClaimFormValues, type ClaimLineValues } from "./form/claimSchema";
import { applyQualityDecision, saveClaimRecord } from "./form/claimService";
import { CLAIM_STEP_LABELS, type ClaimStep } from "./form/claimSteps";
import { GeneralInfoStep } from "./form/GeneralInfoStep";
import { useClaimCatalogs } from "./form/useClaimCatalogs";
import { useClaimLines } from "./form/useClaimLines";
import { useClaimSteps } from "./form/useClaimSteps";
import { useCurrentRegion } from "../../hooks/useCurrentRegion";

type ClaimDraftSnapshot = { step: ClaimStep; values: ClaimFormValues; activeLineIndex: number };

interface ClaimFormModalProps {
  /** Ticket al que se liga la reclamación (alta). */
  ticketId: number;
  ticketNumber: string;
  clientName: string;
  /** Motivo del ticket; sugerencia al registrar la reclamación. */
  ticketTopicId?: number | null;
  /** Del ticket; en edición prevalece lo guardado en la reclamación. */
  contactName?: string | null;
  contactPhone?: string | null;
  clientPhone?: string | null;
  clientContactPersonName?: string | null;
  /** Productos ligados al ticket: pestañas «Productos del ticket» / «Todos los productos». */
  ticketProducts?: TicketProductResponse[];
  inline?: boolean;
  fixedTicketLabel?: string;
  formHostKind?: "ticket" | "task";
  hostTaskId?: number;
  hostTaskStatus?: string;
  ticketStatus?: string;
  onTicketStatusChanged?: () => void;
  /** Ausente = alta. */
  claim?: CustomerClaim;
  initialData?: ClaimInitialData;
  onClose: () => void;
  onSaved: (detail: ClaimDetail) => void;
}

/** RF-R1 a RF-R3: reclamación de clientes PF-FOR-034 (secciones I a IV) en 5 pasos; compone desde `./form`. */
export function ClaimFormModal({
  ticketId,
  ticketNumber,
  clientName,
  ticketTopicId,
  contactName: contactNameProp,
  contactPhone: contactPhoneProp,
  clientPhone: clientPhoneProp,
  clientContactPersonName,
  ticketProducts: ticketProductsProp,
  inline = false,
  fixedTicketLabel,
  formHostKind = "ticket",
  hostTaskId,
  hostTaskStatus,
  ticketStatus,
  onTicketStatusChanged,
  claim,
  initialData,
  onClose,
  onSaved,
}: ClaimFormModalProps) {
  const isEdit = claim !== undefined;
  const draftStorageKey = !isEdit && ticketId > 0 ? enterpriseFormDraftKey("pf034", ticketId) : null;
  const receipts = useReceipts();
  const canTreat = usePermissions().can("claims.treat");
  const [closePromptFor, setClosePromptFor] = useState<ClaimDetail | null>(null);
  const [saveDraftConfirmOpen, setSaveDraftConfirmOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { requestClose, isExiting, panelRef, exitWithSaved } = useEnterpriseFormExit<ClaimDetail>({
    inline,
    onSaved,
    onClose,
    closeModalOnSave: true,
  });
  const catalogs = useClaimCatalogs(ticketId, ticketProductsProp, claim);
  const { defaultCurrency } = useCurrentRegion();

  const [defaultValues] = useState(() =>
    buildClaimDefaultValues({
      claim,
      initialData,
      ticketTopicId,
      contact: { name: contactNameProp, phone: contactPhoneProp, clientPhone: clientPhoneProp, clientContactPersonName },
      defaultCurrency,
    }),
  );
  const form = useForm<ClaimFormValues>({ resolver: zodResolver(claimFormSchema), mode: "onTouched", defaultValues });
  const { control, register, handleSubmit, getValues, reset, setError, formState } = form;
  const { errors, touchedFields, isSubmitting } = formState;
  const lines = useClaimLines(control);

  const topicId = useWatch({ control, name: "topicId" });
  const claimDate = useWatch({ control, name: "claimDate" }) ?? "";
  const qualityIntent = useWatch({ control, name: "qualityIntent" });
  const watchedLines = useWatch({ control, name: "lines" });
  const values = useWatch({ control });

  const selectedTopicName =
    catalogs.topicOptions.find((o) => o.value === topicId)?.label ??
    catalogs.topics.find((t) => String(t.id) === topicId)?.name ??
    "";

  const validateReasonOther = (submitted: ClaimFormValues) => {
    const message = reasonOtherError(selectedTopicName, submitted.reasonOther);
    if (message) setError("reasonOther", { message });
    return message === null;
  };

  const steps = useClaimSteps({
    form,
    values,
    topicName: selectedTopicName,
    canTreat,
    validateReasonOther,
    setActiveLineIndex: lines.setActiveLineIndex,
  });
  const step = steps.step;

  const draft = useEnterpriseFormDraft<ClaimDraftSnapshot>({
    storageKey: draftStorageKey,
    formCode: CLAIM_FORM_CONTROL.code,
    caseCode: ticketNumber,
    receiptAction: "guardar-borrador-reclamacion",
    snapshot: () => ({ step, values: getValues(), activeLineIndex: lines.safeActiveIndex }),
    restore: (saved) => {
      reset(saved.values);
      if (typeof saved.step === "number" && saved.step >= 1 && saved.step <= 5) steps.setStep(saved.step);
      if (typeof saved.activeLineIndex === "number") lines.setActiveLineIndex(Math.max(0, saved.activeLineIndex));
    },
  });

  const stateOf = (field: keyof ClaimFormValues): FieldState =>
    errors[field] ? "error" : touchedFields[field] ? "valid" : "idle";

  const lineFieldState = (index: number, field: keyof ClaimLineValues): FieldState => {
    const lineErr = errors.lines?.[index];
    if (lineErr && typeof lineErr === "object" && lineErr[field]?.message) return "error";
    const lineTouched = touchedFields.lines?.[index];
    if (lineTouched && typeof lineTouched === "object" && lineTouched[field]) return "valid";
    return "idle";
  };

  const finish = (saved: ClaimDetail) => {
    setClosePromptFor(null);
    exitWithSaved(saved);
  };

  async function onSubmit(submitted: ClaimFormValues) {
    setFormError(null);
    if (!validateReasonOther(submitted)) return;
    try {
      const saved = await saveClaimRecord(claim?.id, ticketId, buildClaimRequest(submitted, selectedTopicName));
      clearEnterpriseFormDraft(draftStorageKey);
      receipts.done({
        action: "guardar-reclamacion",
        title: isEdit ? "Reclamación actualizada" : "Reclamación registrada",
        detail: `${CLAIM_FORM_CONTROL.code} · ${saved.claim.ticketNumber}`,
      });
      const detail = await applyQualityDecision(saved, submitted, canTreat);
      if (shouldPromptEnterpriseFormHostClose(formHostKind, ticketId, hostTaskId, ticketStatus, hostTaskStatus)) {
        setClosePromptFor(detail);
      } else {
        finish(detail);
      }
    } catch (err) {
      const fallback = isEdit ? "No se pudo guardar la reclamación" : "No se pudo registrar la reclamación";
      const message = err instanceof ApiError ? err.message : fallback;
      setFormError(message);
      receipts.failed({ action: "error-reclamacion", title: isEdit ? "Error al guardar" : "Error al registrar", detail: message });
    }
  }

  const stepContent =
    step === 1 ? (
      <GeneralInfoStep
        control={control}
        register={register}
        errors={errors}
        stateOf={stateOf}
        formHostKind={formHostKind}
        caseCode={ticketNumber}
        clientName={clientName}
      />
    ) : step === 2 ? (
      <ClaimDetailsStep
        control={control}
        register={register}
        errors={errors}
        stateOf={stateOf}
        topicOptions={catalogs.topicOptions}
        showReasonOther={topicRequiresOther(selectedTopicName)}
        plants={catalogs.plants}
        plantOptions={catalogs.plantOptions}
      />
    ) : step === 3 ? (
      <ClaimProductsStep
        control={control}
        register={register}
        errors={errors}
        lineFieldState={lineFieldState}
        fieldIds={lines.fields.map((f) => f.id)}
        activeIndex={lines.safeActiveIndex}
        onSelect={lines.setActiveLineIndex}
        onAdd={lines.addLine}
        onRemove={lines.removeLine}
        ticketProducts={catalogs.ticketProducts}
      />
    ) : step === 4 ? (
      <ClaimDescriptionStep
        control={control}
        register={register}
        errors={errors}
        stateOf={stateOf}
        anyPrice={hasAnyPrice(watchedLines)}
        claimDate={claimDate}
      />
    ) : (
      <ClaimQualityStep control={control} register={register} errors={errors} qualityIntent={qualityIntent} canTreat={canTreat} />
    );

  // Ctrl/⌘ + Enter avanza de paso y, en el último, guarda.
  const submitRef = useSubmitHotkey<HTMLFormElement>(() => {
    if (step < 5) void steps.next();
    else void handleSubmit(onSubmit)();
  });

  // Ctrl/⌘ + S pide guardar borrador, igual que su botón (con la misma confirmación); nunca abre el «Guardar página» del navegador.
  useSubmitHotkey(() => setSaveDraftConfirmOpen(true), {
    keys: HOTKEYS.saveDraft.keys,
    blockBrowserDefault: true,
    description: HOTKEYS.saveDraft.description,
    rootRef: submitRef,
    enabled: Boolean(draftStorageKey) && !isSubmitting,
  });

  const formBody = (
    <form
      id="claim-form"
      onSubmit={handleSubmit(onSubmit)}
      ref={submitRef}
      noValidate
      className="flex min-w-0 flex-col gap-3 text-left"
    >
      {formError && <FormErrorNotice message={formError} />}
      {stepContent}
    </form>
  );

  const stepper = <ClaimStepper step={step} onSelect={steps.setStep} />;

  const footer = (
    <ClaimFormFooter
      step={step}
      isEdit={isEdit}
      isSubmitting={isSubmitting}
      canSaveDraft={Boolean(draftStorageKey)}
      missing={steps.missing}
      onPrevious={() => steps.setStep((step - 1) as ClaimStep)}
      onCancel={requestClose}
      onSaveDraft={() => setSaveDraftConfirmOpen(true)}
      onNext={() => void steps.next()}
      onRevalidate={() => void steps.revalidateStep()}
      onFocusField={steps.focusField}
    />
  );

  const dialogs = (
    <>
      {closePromptFor && (
        <ClaimClosePrompt
          saved={closePromptFor}
          formHostKind={formHostKind}
          hostTaskId={hostTaskId}
          ticketId={ticketId}
          caseCode={ticketNumber}
          onDone={() => finish(closePromptFor)}
          onTicketStatusChanged={onTicketStatusChanged}
        />
      )}
      {saveDraftConfirmOpen ? (
        <EnterpriseFormSaveDraftConfirmModal
          open
          formCode={CLAIM_FORM_CONTROL.code}
          ticketLabel={ticketNumber}
          onClose={() => setSaveDraftConfirmOpen(false)}
          onConfirm={() => {
            if (!isSubmitting) draft.save();
            setSaveDraftConfirmOpen(false);
          }}
        />
      ) : null}
    </>
  );

  if (inline) {
    return (
      <div ref={panelRef} className="plf-touch-fields overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xs">
        <ClaimInlineHeader
          stepHint={CLAIM_STEP_LABELS[step].hint}
          title={isEdit ? `Editar reclamación · ${ticketNumber}` : "Reclamación de clientes"}
          fixedTicketLabel={fixedTicketLabel}
          onBack={requestClose}
        />
        <div className="border-b border-zinc-100 px-4 py-3 sm:px-6">{stepper}</div>
        <div className="p-4 sm:px-6 sm:pt-6 sm:pb-4">{formBody}</div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200/80 bg-zinc-50/70 px-5 py-3.5 sm:px-6">
          {footer}
        </div>
        {dialogs}
      </div>
    );
  }

  return (
    <>
      <Modal
        title={isEdit ? `Editar · ${ticketNumber}` : `Registrar · ${ticketNumber}`}
        eyebrow={`${CLAIM_FORM_CONTROL.code} · ${CLAIM_STEP_LABELS[step].title}`}
        onClose={onClose}
        isExiting={isExiting}
        onRequestClose={requestClose}
        maxWidth="max-w-4xl"
        footer={<div className="flex w-full items-center gap-3">{footer}</div>}
      >
        <div className="mb-4 -mt-2 border-b border-zinc-100 pb-3">{stepper}</div>
        {formBody}
      </Modal>
      {dialogs}
    </>
  );
}
