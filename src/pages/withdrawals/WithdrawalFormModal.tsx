import { useMemo, useState } from "react";
import { useSubmitHotkey } from "../../hooks/useSubmitHotkey";
import { HOTKEYS } from "../../lib/hotkeys";
import { ApiError } from "../../api/client";
import { withdrawalsApi } from "../../api/withdrawals";
import { EnterpriseFormSaveDraftConfirmModal } from "../../components/app/EnterpriseFormSaveDraftConfirmModal";
import { useEnterpriseFormExit } from "../../components/app/useEnterpriseFormExit";
import { FormErrorNotice } from "../../components/ui/FormErrorNotice";
import { Modal } from "../../components/ui/Modal";
import { useReceipts } from "../../context/useReceipts";
import { shouldPromptEnterpriseFormHostClose } from "../../lib/enterpriseFormHostClose";
import { enterpriseFormDraftKey } from "../../lib/enterpriseFormDrafts";
import { getWithdrawalStepMissing } from "../../lib/enterpriseFormValidation";
import { today } from "../../lib/quality";
import { focusFormField } from "../../lib/validationItems";
import { WITHDRAWAL_FORM_CONTROL } from "../../lib/withdrawals";
import type { TicketProductResponse } from "../../types/api";
import {
  WITHDRAWAL_REASONS,
  type MerchandiseWithdrawal,
  type WithdrawalDetail,
  type WithdrawalReason,
} from "../../types/withdrawals";
import { useWithdrawalDraft } from "./form/useWithdrawalDraft";
import { useWithdrawalLines } from "./form/useWithdrawalLines";
import { useWithdrawalTicket } from "./form/useWithdrawalTicket";
import { WithdrawalExitConfirm, WithdrawalHostClosePrompt } from "./form/WithdrawalDialogs";
import { applyWithdrawalDraft } from "./form/withdrawalDraft";
import { WithdrawalInlineFrame } from "./form/WithdrawalInlineFrame";
import { initialWithdrawalLines, withdrawalLinesTotal, type InitialWithdrawalLine } from "./form/withdrawalLines";
import { WITHDRAWAL_STEPS } from "./form/withdrawalOptions";
import { WithdrawalRequestStep } from "./form/WithdrawalRequestStep";
import { buildWithdrawalRequest, withdrawalSnapshot } from "./form/withdrawalRequest";
import { WithdrawalStepper } from "./form/WithdrawalStepper";
import {
  firstErrorLineKey,
  validateLinesStep,
  validateRequestStep,
  validateWithdrawal,
  type WithdrawalFormErrors,
} from "./form/withdrawalValidation";
import { WithdrawalWizardFooter } from "./form/WithdrawalWizardFooter";
import { WithdrawalLinesSpreadsheet } from "./WithdrawalLinesSpreadsheet";
import { useCurrentRegion } from "../../hooks/useCurrentRegion";

/** El campo que se enfoca existe solo cuando su paso está montado: se espera a que entre. */
const FOCUS_AFTER_STEP_MS = 60;

/** Sin productos del ticket: constante para no estrenar un arreglo en cada render. */
const NO_TICKET_PRODUCTS: TicketProductResponse[] = [];

interface Props {
  /** Si viene de la ficha del ticket, el ticket queda fijo; desde el listado de retiros el u... */
  ticketId?: number;
  ticketNumber?: string;
  ticketClientName?: string;
  /** Productos registrados en el ticket para priorizar en la selección. */
  ticketProducts?: TicketProductResponse[];
  /** Líneas iniciales prellenadas al migrar de otro formulario del ticket. */
  initialLines?: InitialWithdrawalLine[];
  /** Solicitud existente cuando se entra por «Editar» (sólo en estado Solicitado, RF-W2). */
  withdrawal?: MerchandiseWithdrawal;
  /** Estado actual del ticket para preguntar si desea cerrarlo al crear la solicitud. */
  ticketStatus?: string;
  onTicketStatusChanged?: () => void;
  /** Renderiza como vista embebida a página completa en lugar de ventana modal. */
  inline?: boolean;
  formHostKind?: "ticket" | "task";
  hostTaskId?: number;
  hostTaskStatus?: string;
  onClose: () => void;
  onSaved: (detail: WithdrawalDetail) => void;
}

/** RF-W1 / RF-W2 / PF-FOR-068: asistente por pasos para registrar o editar la Solicitud de... */
export function WithdrawalFormModal({
  ticketId: fixedTicketId,
  ticketNumber: fixedTicketNumber,
  ticketClientName: fixedClientName,
  ticketProducts = NO_TICKET_PRODUCTS,
  initialLines,
  withdrawal,
  ticketStatus,
  onTicketStatusChanged,
  inline = false,
  formHostKind = "ticket",
  hostTaskId,
  hostTaskStatus,
  onClose,
  onSaved,
}: Props) {
  const receipts = useReceipts();
  const isEditing = Boolean(withdrawal);
  const lockedTicketId = fixedTicketId ?? withdrawal?.ticketId;
  const activeTicketId = lockedTicketId ?? 0;
  const draftStorageKey = !isEditing && activeTicketId > 0 ? enterpriseFormDraftKey("pf068", activeTicketId) : null;

  const [step, setStep] = useState<number>(1);
  const [stepDirection, setStepDirection] = useState<"forward" | "backward">("forward");
  const ticket = useWithdrawalTicket({ lockedTicketId, fixedClientName, fixedTicketNumber, withdrawal });
  const [requestDate, setRequestDate] = useState(withdrawal?.requestDate ?? today());
  const [reason, setReason] = useState<WithdrawalReason>(withdrawal?.reason ?? WITHDRAWAL_REASONS[0]);
  const [errorOrigin, setErrorOrigin] = useState<string>(withdrawal?.errorOrigin ?? "");
  // Sin elección propia ni retiro guardado, la moneda es la de la región (GTQ en Guatemala).
  const { defaultCurrency } = useCurrentRegion();
  const [chosenCurrency, setCurrency] = useState<string | null>(withdrawal?.currency ?? null);
  const currency = chosenCurrency ?? defaultCurrency;
  const { lines, setLines, highlightLineKey, setHighlightLineKey, patchLine, addLine, removeLine, rowRef } =
    useWithdrawalLines(() => initialWithdrawalLines({ withdrawal, initialLines, ticketProducts }), step);

  const [errors, setErrors] = useState<WithdrawalFormErrors>({ byLine: {} });
  const [banner, setBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [saveDraftConfirmOpen, setSaveDraftConfirmOpen] = useState(false);
  const [completedWithdrawal, setCompletedWithdrawal] = useState<WithdrawalDetail | null>(null);
  const { requestClose, isExiting, panelRef, exitWithSaved } = useEnterpriseFormExit<WithdrawalDetail>({
    inline,
    onSaved,
    onClose,
  });

  const draft = useWithdrawalDraft(draftStorageKey, (saved) =>
    applyWithdrawalDraft(saved, { setStep, setRequestDate, setReason, setErrorOrigin, setCurrency, setLines }),
  );

  const snapshot = withdrawalSnapshot({
    selectedTicketId: ticket.selectedTicketId,
    requestDate,
    reason,
    errorOrigin,
    currency,
    lines,
  });
  // Lo que había al abrir, antes de recuperar el borrador: un borrador recuperado cuenta como cambio.
  const [cleanSnapshot, setCleanSnapshot] = useState(snapshot);
  const isDirty = cleanSnapshot !== snapshot;

  const requestFields = {
    hasTicket: Boolean(lockedTicketId || ticket.selectedTicketId),
    requestDate,
    reason,
    currency,
  };
  const { selectedTicketId, displayTicketNumber } = ticket;

  const missing = useMemo(
    () =>
      getWithdrawalStepMissing({
        step: step as 1 | 2,
        lockedTicketId,
        selectedTicketId,
        requestDate,
        reason,
        currency,
        lines,
      }),
    [step, lockedTicketId, selectedTicketId, requestDate, reason, currency, lines],
  );

  const saveDraft = () => draft.save({ step, requestDate, reason, errorOrigin, currency, lines });

  function handleSaveDraft() {
    if (!draftStorageKey || saving) return;
    saveDraft();
    setCleanSnapshot(snapshot);
    receipts.done({
      action: "guardar-borrador-retiro",
      title: "Borrador guardado",
      detail: `${WITHDRAWAL_FORM_CONTROL.code}${displayTicketNumber ? ` · ${displayTicketNumber}` : ""}`,
    });
  }

  function handleRequestClose() {
    if (saving) return;
    if (!isEditing && isDirty && draftStorageKey) {
      setConfirmCloseOpen(true);
      return;
    }
    requestClose();
  }

  function validateStep(stepNumber: number): boolean {
    if (stepNumber === 1) {
      const result = validateRequestStep(errors, requestFields, today());
      setErrors(result.errors);
      return result.ok;
    }
    if (stepNumber === 2) {
      const result = validateLinesStep(errors, lines);
      setErrors(result.errors);
      if (result.badLineKey !== null) setHighlightLineKey(result.badLineKey);
      return result.ok;
    }
    return true;
  }

  function handleNextStep() {
    setBanner(null);
    if (!validateStep(step)) return;
    setStepDirection("forward");
    setStep((s) => Math.min(WITHDRAWAL_STEPS.length, s + 1));
  }

  function handlePrevStep() {
    setBanner(null);
    setStepDirection("backward");
    setStep((s) => Math.max(1, s - 1));
  }

  async function handleSubmit() {
    setBanner(null);
    const { errors: validation, firstErrorStep } = validateWithdrawal(requestFields, lines, today());
    setErrors(validation);
    if (firstErrorStep !== null) {
      setStepDirection(firstErrorStep >= step ? "forward" : "backward");
      setStep(firstErrorStep);
      if (firstErrorStep === 2) {
        const badLineKey = firstErrorLineKey(lines, validation.byLine);
        if (badLineKey !== null) setHighlightLineKey(badLineKey);
      }
      return;
    }

    const payload = buildWithdrawalRequest({ requestDate, reason, errorOrigin, currency, lines });
    const targetTicketId = lockedTicketId ?? Number(selectedTicketId);

    setSaving(true);
    try {
      const saved =
        isEditing && withdrawal
          ? await withdrawalsApi.update(withdrawal.id, payload)
          : await withdrawalsApi.create(targetTicketId, payload);
      draft.clear();
      receipts.done({
        action: "guardar-retiro",
        title: isEditing ? "Solicitud de retiro actualizada" : "Solicitud de retiro emitida",
        detail: `${WITHDRAWAL_FORM_CONTROL.code} · ${saved.withdrawal.number}`,
      });

      if (
        !isEditing &&
        shouldPromptEnterpriseFormHostClose(formHostKind, targetTicketId, hostTaskId, ticketStatus, hostTaskStatus)
      ) {
        setCompletedWithdrawal(saved);
      } else {
        exitWithSaved(saved);
      }
    } catch (e) {
      setBanner(e instanceof ApiError ? e.message : "No se pudo guardar la solicitud de retiro. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  /** Lleva al paso del campo pendiente (y a su renglón, si es de uno) y lo enfoca. */
  function focusWithdrawalField(fieldId: string) {
    const lineMatch = /^withdrawal-line-(\d+)-/.exec(fieldId);
    if (lineMatch) {
      setHighlightLineKey(Number(lineMatch[1]));
      if (step !== 2) {
        setStepDirection("forward");
        setStep(2);
      }
    } else if (step !== 1) {
      setStepDirection("backward");
      setStep(1);
    }
    setTimeout(() => focusFormField(fieldId), FOCUS_AFTER_STEP_MS);
  }

  const isWideStep = step === 2;
  const title = isEditing ? `Editar solicitud ${withdrawal?.number ?? ""}` : "Solicitud de retiro de mercancía";
  const stepPanelClass = stepDirection === "forward" ? "animate-plf-step-forward" : "animate-plf-step-backward";

  const footer = (
    <WithdrawalWizardFooter
      step={step}
      saving={saving}
      isEditing={isEditing}
      showSaveDraft={Boolean(draftStorageKey)}
      missing={missing}
      onPrev={handlePrevStep}
      onCancel={handleRequestClose}
      onSaveDraft={() => setSaveDraftConfirmOpen(true)}
      onNext={handleNextStep}
      onInvalidNext={() => {
        validateStep(step);
      }}
      onSubmit={handleSubmit}
      onInvalidSubmit={() => {
        const { errors: validation, firstErrorStep } = validateWithdrawal(requestFields, lines, today());
        setErrors(validation);
        if (firstErrorStep !== null) setStep(firstErrorStep);
      }}
      onFocusField={focusWithdrawalField}
    />
  );

  // Ctrl/⌘ + Enter avanza de paso y, en el último, valida y guarda.
  const submitRef = useSubmitHotkey<HTMLFormElement>(() => {
    if (saving) return;
    if (step < WITHDRAWAL_STEPS.length) handleNextStep();
    else void handleSubmit();
  });

  // Ctrl/⌘ + S pide guardar borrador, igual que su botón (con la misma confirmación); nunca abre el «Guardar página» del navegador.
  useSubmitHotkey(() => setSaveDraftConfirmOpen(true), {
    keys: HOTKEYS.saveDraft.keys,
    blockBrowserDefault: true,
    description: HOTKEYS.saveDraft.description,
    rootRef: submitRef,
    enabled: Boolean(draftStorageKey) && !saving,
  });

  const body = (
    <form
      ref={submitRef}
      onSubmit={(e) => e.preventDefault()}
      noValidate
      className={`flex w-full flex-col gap-4 text-left ${isWideStep ? "max-w-none" : "mx-auto max-w-4xl"}`}
    >
      {banner && <FormErrorNotice message={banner} />}

      {step === 1 && (
        <WithdrawalRequestStep
          key="withdrawal-step-1"
          className={stepPanelClass}
          errors={errors}
          hasTicketContext={ticket.hasTicketContext}
          canChangeTicket={!lockedTicketId}
          onChangeTicket={ticket.clearTicket}
          codeLabel={formHostKind === "task" ? "Tarea" : "Ticket"}
          ticketNumber={displayTicketNumber ?? "—"}
          companyName={ticket.companyName}
          selectedTicketId={selectedTicketId}
          onSelectTicket={ticket.setSelectedTicketId}
          reason={reason}
          onReasonChange={setReason}
          requestDate={requestDate}
          onRequestDateChange={setRequestDate}
          errorOrigin={errorOrigin}
          onErrorOriginChange={setErrorOrigin}
          currency={currency}
          onCurrencyChange={setCurrency}
        />
      )}

      {step === 2 && (
        <div key="withdrawal-step-2" className={stepPanelClass}>
          <WithdrawalLinesSpreadsheet
            lines={lines}
            currency={currency}
            ticketProducts={ticketProducts}
            linesError={errors.lines}
            byLine={errors.byLine}
            totalValue={withdrawalLinesTotal(lines)}
            highlightLineKey={highlightLineKey}
            rowRef={rowRef}
            onPatch={patchLine}
            onAddLine={addLine}
            onRemoveLine={removeLine}
          />
        </div>
      )}
    </form>
  );

  return (
    <>
      {inline ? (
        <WithdrawalInlineFrame
          panelRef={panelRef}
          wide={isWideStep}
          title={title}
          onBack={handleRequestClose}
          stepper={<WithdrawalStepper step={step} />}
          footer={footer}
        >
          {body}
        </WithdrawalInlineFrame>
      ) : (
        <Modal
          title={title}
          eyebrow={WITHDRAWAL_FORM_CONTROL.code}
          onClose={onClose}
          isExiting={isExiting}
          onRequestClose={handleRequestClose}
          maxWidth={isWideStep ? "max-w-[96vw] 2xl:max-w-[1720px] w-full" : "max-w-4xl"}
          footer={footer}
        >
          <div className="mb-4 -mt-2 border-b border-line-soft pb-3">
            <WithdrawalStepper step={step} />
          </div>
          {body}
        </Modal>
      )}

      {saveDraftConfirmOpen && (
        <EnterpriseFormSaveDraftConfirmModal
          open
          formCode={WITHDRAWAL_FORM_CONTROL.code}
          ticketLabel={displayTicketNumber ?? undefined}
          onClose={() => setSaveDraftConfirmOpen(false)}
          onConfirm={() => {
            handleSaveDraft();
            setSaveDraftConfirmOpen(false);
          }}
        />
      )}

      {confirmCloseOpen && (
        <WithdrawalExitConfirm
          onDiscard={() => {
            draft.clear();
            setConfirmCloseOpen(false);
            requestClose();
          }}
          onKeepEditing={() => setConfirmCloseOpen(false)}
          onSaveDraft={() => {
            saveDraft();
            setConfirmCloseOpen(false);
            requestClose();
          }}
        />
      )}

      {completedWithdrawal && (
        <WithdrawalHostClosePrompt
          completed={completedWithdrawal}
          formHostKind={formHostKind}
          hostTaskId={hostTaskId}
          taskNumber={fixedTicketNumber ?? ""}
          ticketId={lockedTicketId ?? Number(selectedTicketId)}
          onDone={() => {
            const done = completedWithdrawal;
            setCompletedWithdrawal(null);
            exitWithSaved(done);
          }}
          onTicketStatusChanged={onTicketStatusChanged}
        />
      )}
    </>
  );
}
