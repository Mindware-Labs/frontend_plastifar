import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState, type KeyboardEvent } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ApiError } from "../../api/client";
import { EnterpriseFormSaveDraftConfirmModal } from "../../components/app/EnterpriseFormSaveDraftConfirmModal";
import { useEnterpriseFormDraft } from "../../components/app/useEnterpriseFormDraft";
import { useEnterpriseFormExit } from "../../components/app/useEnterpriseFormExit";
import type { FieldState } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { useAuth } from "../../context/useAuth";
import { useReceipts } from "../../context/useReceipts";
import { usePlantsCatalog } from "../../lib/catalogQueries";
import { shouldPromptEnterpriseFormHostClose } from "../../lib/enterpriseFormHostClose";
import { clearEnterpriseFormDraft, enterpriseFormDraftKey } from "../../lib/enterpriseFormDrafts";
import { HCA_FORM_CONTROL } from "../../lib/hcaForm109";
import type { TicketProductResponse } from "../../types/api";
import type { CorrectiveActionSheet } from "../../types/quality";
import type { Plant, ProductLine } from "../../types/settings";
import { ActionPlanStep } from "./form/ActionPlanStep";
import { FactsStep } from "./form/FactsStep";
import { HcaClosePrompt } from "./form/HcaClosePrompt";
import { HcaFormFooter } from "./form/HcaFormFooter";
import {
  buildDefaultValues,
  buildSheetRequest,
  resolveSheetRefs,
  restoreDraftValues,
  sheetRefsProblem,
  withoutPendingFiles,
  type HcaDefaults,
} from "./form/hcaFormValues";
import { HcaInlineHeader } from "./form/HcaInlineHeader";
import { hcaFormSchema, type HcaFormValues } from "./form/hcaSchema";
import { saveHcaSheet } from "./form/hcaSheetService";
import { HcaStepper } from "./form/HcaStepper";
import { HCA_STEP_LABELS, hcaModalMaxWidth, type HcaStep } from "./form/hcaSteps";
import { IdentificationStep } from "./form/IdentificationStep";
import { ParticipantsStep } from "./form/ParticipantsStep";
import { useHcaEditExtras } from "./form/useHcaEditExtras";
import { useHcaCauses, useHcaParticipants, useHcaPlanRows } from "./form/useHcaRows";
import { useHcaSteps } from "./form/useHcaSteps";
import { useProductLineProposal } from "./form/useProductLineProposal";

const EMPTY_PLANTS: Plant[] = [];

type HcaDraftSnapshot = { step: HcaStep; values: HcaFormValues };

export interface HcaFormModalProps {
  inline?: boolean;
  sheet?: CorrectiveActionSheet;
  productLines: ProductLine[];
  defaults?: HcaDefaults;
  fixedTicketLabel?: string;
  ticketClientName?: string;
  ticketProductLineId?: number | null;
  /** Productos del ticket: selector con pestañas como PF-FOR-291. */
  ticketProducts?: TicketProductResponse[];
  ticketStatus?: string;
  formHostKind?: "ticket" | "task";
  hostTaskId?: number;
  hostTaskStatus?: string;
  onTicketStatusChanged?: () => void;
  onClose: () => void;
  onSaved: (sheet: CorrectiveActionSheet) => void;
}

/** PF-FOR-109 · Hecho, Causa y Acción en 4 pasos; compone pasos, borrador, guardado y cierre desde `./form`. */
export function HcaFormModal({
  inline = false,
  sheet,
  productLines,
  defaults,
  fixedTicketLabel,
  ticketClientName,
  ticketProductLineId,
  ticketProducts,
  ticketStatus,
  formHostKind = "ticket",
  hostTaskId,
  hostTaskStatus,
  onTicketStatusChanged,
  onClose,
  onSaved,
}: HcaFormModalProps) {
  const isEdit = sheet !== undefined;
  const contextCodeLabel = formHostKind === "task" ? "Tarea" : "Ticket";
  const draftTicketId = defaults?.ticketId ?? null;
  const draftStorageKey = !isEdit && draftTicketId ? enterpriseFormDraftKey("pf109", draftTicketId) : null;
  const { user } = useAuth();
  const receipts = useReceipts();
  const [saveDraftConfirmOpen, setSaveDraftConfirmOpen] = useState(false);
  const [closePromptFor, setClosePromptFor] = useState<CorrectiveActionSheet | null>(null);
  // Catálogo compartido con la lista; si falla, queda vacío.
  const plants = usePlantsCatalog().data ?? EMPTY_PLANTS;
  const { requestClose, isExiting, panelRef, exitWithSaved } = useEnterpriseFormExit<CorrectiveActionSheet>({
    inline,
    onSaved,
    onClose,
  });

  const elaboradoLabel =
    sheet?.createdByName ??
    ([user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.email || "Usuario actual");

  const [defaultValues] = useState(() => buildDefaultValues({ sheet, defaults, ticketProductLineId, user }));
  const form = useForm<HcaFormValues>({ resolver: zodResolver(hcaFormSchema), mode: "onTouched", defaultValues });
  const { control, register, handleSubmit, getValues, reset, setValue, trigger, formState } = form;
  const { errors, touchedFields, isSubmitting } = formState;

  const causes = useHcaCauses(control);
  const plan = useHcaPlanRows(control, getValues, setValue);
  const participants = useHcaParticipants(control, getValues, setValue);
  const extras = useHcaEditExtras({
    sheet,
    user,
    replacePlan: plan.replace,
    setPlanStaffLabels: plan.setServerLabels,
    replaceParticipants: participants.replace,
  });
  const values = useWatch({ control });
  const steps = useHcaSteps(trigger, values);
  const proposeProductLine = useProductLineProposal(getValues, setValue);
  const caseCode = fixedTicketLabel?.split(" ")[0];
  const draft = useEnterpriseFormDraft<HcaDraftSnapshot>({
    storageKey: draftStorageKey,
    formCode: HCA_FORM_CONTROL.code,
    caseCode: caseCode ?? "",
    receiptAction: "guardar-borrador-hca",
    snapshot: () => ({ step: steps.step, values: withoutPendingFiles(getValues()) }),
    restore: (saved) => {
      reset(restoreDraftValues(saved.values));
      if (typeof saved.step === "number" && saved.step >= 1 && saved.step <= 4) steps.setStep(saved.step);
    },
  });

  const stateOf = (field: keyof HcaFormValues): FieldState =>
    errors[field] ? "error" : touchedFields[field] ? "valid" : "idle";

  /**
   * Hoja dada de alta en un intento que luego fallo (una accion o un participante):
   * el reintento la sigue como edicion en vez de crear otra HCA duplicada.
   */
  const createdSheetIdRef = useRef<number | undefined>(undefined);

  const finish = (saved: CorrectiveActionSheet) => {
    setClosePromptFor(null);
    exitWithSaved(saved);
  };

  async function onSubmit(submitted: HcaFormValues) {
    const refs = resolveSheetRefs(submitted, { sheet, defaults, ticketProductLineId, productLines });
    const problem = sheetRefsProblem(refs, submitted.detectedAt);
    if (problem) {
      receipts.failed(problem);
      return;
    }
    try {
      const { sheet: saved, evidenceFailures } = await saveHcaSheet({
        sheetId: sheet?.id ?? createdSheetIdRef.current,
        request: buildSheetRequest(submitted, refs, sheet?.ticketId ?? defaults?.ticketId ?? null),
        planRows: submitted.planItems,
        participantRows: submitted.participants,
        originalParticipants: extras.originalParticipantsRef.current,
        // Lo que ya quedo guardado se anota en el formulario: si un paso
        // posterior falla, reintentar no repite altas.
        progress: {
          onSheetSaved: (id) => {
            if (!isEdit) createdSheetIdRef.current = id;
          },
          onPlanItemSaved: (index, itemId) => {
            const row = submitted.planItems[index];
            setValue(`planItems.${index}.serverId`, itemId);
            setValue(`planItems.${index}.evidenceFiles`, []);
            setValue(
              `planItems.${index}.evidence`,
              row.evidence.filter((file) => !row.removedEvidenceIds.includes(file.id)),
            );
            setValue(`planItems.${index}.removedEvidenceIds`, []);
          },
          onParticipantRemoved: (id) => {
            extras.originalParticipantsRef.current = extras.originalParticipantsRef.current.filter((p) => p.id !== id);
          },
          onParticipantAdded: (index, participant) => {
            setValue(`participants.${index}.serverId`, participant.id);
            extras.originalParticipantsRef.current = [...extras.originalParticipantsRef.current, participant];
          },
        },
      });
      clearEnterpriseFormDraft(draftStorageKey);
      receipts.done({
        action: "guardar-hca",
        title: isEdit ? "HCA actualizada" : "HCA creada",
        detail: `PF-FOR-109 · ${saved.number}`,
      });
      if (evidenceFailures.length > 0) {
        receipts.failed({
          action: "error-evidencias-hca",
          title: "Evidencias sin guardar",
          detail: `Edita ${saved.number} para reintentar. ${evidenceFailures.join(" · ")}`,
        });
      }
      const hostTicketId = Number(saved.ticketId ?? defaults?.ticketId ?? 0);
      if (shouldPromptEnterpriseFormHostClose(formHostKind, hostTicketId, hostTaskId, ticketStatus, hostTaskStatus)) {
        setClosePromptFor(saved);
      } else {
        finish(saved);
      }
    } catch (err) {
      const fallback = isEdit ? "No se pudo guardar la HCA" : "No se pudo crear la HCA";
      receipts.failed({ action: "error-hca", title: "Error al guardar", detail: err instanceof ApiError ? err.message : fallback });
    }
  }

  const step = steps.step;

  const handleKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (!(e.metaKey || e.ctrlKey) || e.key !== "Enter") return;
    e.preventDefault();
    if (step < 4) void steps.next();
    else void handleSubmit(onSubmit)();
  };

  const stepContent =
    step === 1 ? (
      <IdentificationStep
        control={control}
        register={register}
        setValue={setValue}
        errors={errors}
        stateOf={stateOf}
        sheet={sheet}
        elaboradoLabel={elaboradoLabel}
        currentUser={user}
        plants={plants}
        ticketProducts={ticketProducts}
        onProductChange={(productId) => void proposeProductLine(productId)}
      />
    ) : step === 2 ? (
      <FactsStep
        control={control}
        register={register}
        errors={errors}
        causes={causes}
        contextCodeLabel={contextCodeLabel}
        fixedTicketLabel={fixedTicketLabel}
        ticketClientName={ticketClientName}
      />
    ) : step === 3 ? (
      <ActionPlanStep
        control={control}
        register={register}
        errors={errors}
        plan={plan}
        currentUser={user}
        loadingExtras={extras.loading}
      />
    ) : (
      <ParticipantsStep
        control={control}
        register={register}
        getValues={getValues}
        errors={errors}
        participants={participants}
        currentStaffId={user?.staffId}
        elaboradoLabel={elaboradoLabel}
      />
    );

  const formBody = (
    <form id="hca-form" onSubmit={handleSubmit(onSubmit)} onKeyDown={handleKeyDown} noValidate className="flex flex-col gap-3 text-left">
      {stepContent}
    </form>
  );

  const stepper = <HcaStepper step={step} onSelect={steps.setStep} />;

  const footer = (
    <HcaFormFooter
      step={step}
      isEdit={isEdit}
      isSubmitting={isSubmitting}
      canSaveDraft={Boolean(draftStorageKey)}
      missing={steps.missing}
      onPrevious={() => steps.setStep((step - 1) as HcaStep)}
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
        <HcaClosePrompt
          saved={closePromptFor}
          formHostKind={formHostKind}
          hostTaskId={hostTaskId}
          ticketId={Number(closePromptFor.ticketId ?? defaults?.ticketId ?? 0)}
          fixedTicketLabel={fixedTicketLabel}
          onDone={() => finish(closePromptFor)}
          onTicketStatusChanged={onTicketStatusChanged}
        />
      )}
      {saveDraftConfirmOpen ? (
        <EnterpriseFormSaveDraftConfirmModal
          open
          formCode={HCA_FORM_CONTROL.code}
          ticketLabel={caseCode}
          onClose={() => setSaveDraftConfirmOpen(false)}
          onConfirm={() => {
            if (!isSubmitting) draft.save();
            setSaveDraftConfirmOpen(false);
          }}
        />
      ) : null}
    </>
  );

  const title = sheet ? `Editar ${sheet.number}` : null;

  if (inline) {
    return (
      <div ref={panelRef} className="plf-touch-fields rounded-xl border border-line bg-white shadow-2xs overflow-hidden">
        <HcaInlineHeader
          stepHint={HCA_STEP_LABELS[step].hint}
          title={title ?? "Hecho, Causa y Acción (HCA)"}
          fixedTicketLabel={fixedTicketLabel}
          onBack={requestClose}
        />
        <div className="border-b border-line-soft py-3 px-4 sm:px-6">{stepper}</div>
        <div className="p-4 sm:p-6">{formBody}</div>
        <div className="border-t border-line bg-zinc-50/70 px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          {footer}
        </div>
        {dialogs}
      </div>
    );
  }

  return (
    <>
      <Modal
        closeOnBackdropClick={false}
        maxWidth={hcaModalMaxWidth(step)}
        eyebrow={sheet ? `HCA #${sheet.number} · PF-FOR-109` : "PF-FOR-109 · Hecho, Causa y Acción"}
        title={title ?? "Nueva HCA"}
        description={`Paso ${step} de 4: ${HCA_STEP_LABELS[step].title}. ${HCA_STEP_LABELS[step].hint}.`}
        onClose={onClose}
        isExiting={isExiting}
        onRequestClose={requestClose}
        footer={<div className="flex w-full items-center justify-between gap-3">{footer}</div>}
      >
        <div className="mb-4 -mt-2 border-b border-line-soft pb-3">{stepper}</div>
        {formBody}
      </Modal>
      {dialogs}
    </>
  );
}
