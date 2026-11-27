import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useSubmitHotkey } from "../../hooks/useSubmitHotkey";
import { HOTKEYS } from "../../lib/hotkeys";
import { useForm, useWatch } from "react-hook-form";
import { ApiError } from "../../api/client";
import { discrepanciesApi } from "../../api/discrepancies";
import { EnterpriseFormSaveDraftConfirmModal } from "../../components/app/EnterpriseFormSaveDraftConfirmModal";
import { useEnterpriseFormExit } from "../../components/app/useEnterpriseFormExit";
import { Modal } from "../../components/ui/Modal";
import { useReceipts } from "../../context/useReceipts";
import { DISCREPANCY_FORM_CONTROL } from "../../lib/discrepancies";
import { shouldPromptEnterpriseFormHostClose } from "../../lib/enterpriseFormHostClose";
import { clearEnterpriseFormDraft, enterpriseFormDraftKey } from "../../lib/enterpriseFormDrafts";
import { ticketProductLabelMap, ticketProductsToLookupOptions } from "../../lib/ticketProducts";
import type { TicketProductResponse } from "../../types/api";
import type { DiscrepancyDetail, LoadDiscrepancy } from "../../types/discrepancies";
import { DiscrepancyClosePrompt } from "./form/DiscrepancyClosePrompt";
import { DiscrepancyFormFooter } from "./form/DiscrepancyFormFooter";
import { buildDefaultLines, buildSaveRequest, type DiscrepancyInitialLine } from "./form/discrepancyFormValues";
import { DiscrepancyInlineHeader } from "./form/DiscrepancyInlineHeader";
import { parseNote } from "./form/discrepancyNote";
import { discrepancyFormSchema, emptyLine, type DiscrepancyFormValues } from "./form/discrepancySchema";
import { DiscrepancyStepper } from "./form/DiscrepancyStepper";
import { LinesStep } from "./form/LinesStep";
import { OriginStep } from "./form/OriginStep";
import { NOTIFICATION_ITEM, unansweredFindingItems } from "./form/securityChecklist";
import { SecurityStep } from "./form/SecurityStep";
import { shortTicketLabel } from "./form/ticketLabel";
import { useDiscrepancyDraft, type DiscrepancyStep } from "./form/useDiscrepancyDraft";
import { useDiscrepancyLines } from "./form/useDiscrepancyLines";
import { useDiscrepancySteps } from "./form/useDiscrepancySteps";
import { useDiscrepancyTicket } from "./form/useDiscrepancyTicket";
import { useSecurityChecks } from "./form/useSecurityChecks";

const MODAL_STEP_DESCRIPTIONS: Record<DiscrepancyStep, string> = {
  1: "Paso 1 de 3: Identificación del caso y fecha de investigación.",
  2: "Paso 2 de 3: Tabla de productos en discrepancia y notas operativas.",
  3: "Paso 3 de 3: Evaluación de los 9 puntos de seguridad de la carga.",
};

interface DiscrepancyFormModalProps {
  /** Ausente = alta. */
  discrepancy?: LoadDiscrepancy;
  /** Ticket fijado de antemano (alta desde un ticket concreto). */
  ticketId?: number;
  fixedTicketLabel?: string;
  ticketClientName?: string;
  ticketClientId?: number;
  ticketStatus?: string;
  onTicketStatusChanged?: () => void;
  /** Productos ligados al ticket: prellenan líneas y aparecen como recomendados al buscar. */
  ticketProducts?: TicketProductResponse[];
  initialData?: { note?: string; lines?: DiscrepancyInitialLine[] };
  onClose: () => void;
  onSaved: (detail: DiscrepancyDetail) => void;
  formHostKind?: "ticket" | "task";
  hostTaskId?: number;
  hostTaskStatus?: string;
  /** Si es true, se renderiza como una página completa dentro de la pestaña en vez de una ventana modal. */
  inline?: boolean;
}

/** Investigación de discrepancia de carga (PF-FOR-291) en 3 pasos; compone pasos, borrador y cierre desde `./form`. */
export function DiscrepancyFormModal({
  discrepancy,
  ticketId,
  fixedTicketLabel,
  ticketClientName,
  ticketClientId,
  ticketStatus,
  onTicketStatusChanged,
  ticketProducts,
  initialData,
  onClose,
  onSaved,
  inline = false,
  formHostKind = "ticket",
  hostTaskId,
  hostTaskStatus,
}: DiscrepancyFormModalProps) {
  const isEdit = discrepancy !== undefined;
  const contextCodeLabel = formHostKind === "task" ? "Tarea" : "Ticket";
  const receipts = useReceipts();
  const recommendedProductOptions = useMemo(() => ticketProductsToLookupOptions(ticketProducts), [ticketProducts]);
  const ticketProductLabels = useMemo(() => ticketProductLabelMap(ticketProducts), [ticketProducts]);
  const [saveDraftConfirmOpen, setSaveDraftConfirmOpen] = useState(false);
  const [closePromptFor, setClosePromptFor] = useState<DiscrepancyDetail | null>(null);
  const { requestClose, isExiting, panelRef, exitWithSaved } = useEnterpriseFormExit<DiscrepancyDetail>({
    inline,
    onSaved,
    onClose,
  });

  const ticket = useDiscrepancyTicket({ discrepancy, ticketId, fixedTicketLabel, ticketClientName, ticketClientId, formHostKind });
  const [initialNote] = useState(() => parseNote(discrepancy?.note ?? initialData?.note));
  const [discrepancyDate, setDiscrepancyDate] = useState(initialNote.date);
  const draftStorageKey = !isEdit && ticket.initialTicketId ? enterpriseFormDraftKey("pf291", ticket.initialTicketId) : null;
  const lineDefaults = {
    clientId: ticket.initialClientId ? String(ticket.initialClientId) : "",
    claimRef: ticket.derivedTicketNumber,
  };

  const form = useForm<DiscrepancyFormValues>({
    resolver: zodResolver(discrepancyFormSchema),
    mode: "onTouched",
    defaultValues: {
      ticketId: discrepancy ? String(discrepancy.ticketId) : ticketId ? String(ticketId) : "",
      note: initialNote.note,
      lines: buildDefaultLines({ discrepancy, initialLines: initialData?.lines, ticketProducts, defaults: lineDefaults }),
    },
  });
  const { control, register, handleSubmit, setValue, getValues, reset, formState } = form;
  const { errors, touchedFields, isSubmitting } = formState;

  const lines = useDiscrepancyLines(control, () => emptyLine(lineDefaults.clientId, lineDefaults.claimRef));
  const watchedLines = useWatch({ control, name: "lines" });
  const noteValue = useWatch({ control, name: "note" }) ?? "";
  const ticketIdValue = useWatch({ control, name: "ticketId" }) ?? "";
  const security = useSecurityChecks(discrepancy?.checks);
  const steps = useDiscrepancySteps({
    form,
    linesCount: lines.fields.length,
    lines: watchedLines ?? [],
    ticketIdValue,
    discrepancyDate,
    checks: security.checks,
    anyPositive: security.anyPositive,
    derivedTicketNumber: ticket.derivedTicketNumber,
    setActiveLineIndex: lines.setActiveLineIndex,
  });
  const caseCode = shortTicketLabel(ticket.ticketLabel, fixedTicketLabel);
  const draft = useDiscrepancyDraft({
    storageKey: draftStorageKey,
    caseCode: caseCode ?? "",
    snapshot: () => ({
      step: steps.step,
      values: getValues(),
      activeLineIndex: lines.safeActiveIndex,
      discrepancyDate,
      checks: security.checks,
    }),
    restore: (saved) => {
      reset(saved.values);
      if (saved.step) steps.setStep(saved.step);
      if (saved.activeLineIndex !== undefined) lines.setActiveLineIndex(saved.activeLineIndex);
      if (saved.discrepancyDate !== undefined) setDiscrepancyDate(saved.discrepancyDate);
      if (saved.checks) security.setChecks(saved.checks);
    },
  });

  const finish = (saved: DiscrepancyDetail) => {
    setClosePromptFor(null);
    exitWithSaved(saved);
  };

  async function onSubmit(values: DiscrepancyFormValues) {
    const unanswered = unansweredFindingItems(security.checks);
    if (unanswered.length > 0) {
      receipts.failed({
        action: "seguridad-incompleta",
        title: "Puntos de seguridad requeridos",
        detail: `Faltan ${unanswered.length} puntos de seguridad por evaluar (marca Positivo o Negativo).`,
      });
      steps.setStep(3);
      return;
    }
    if (security.anyPositive && !security.checks[NOTIFICATION_ITEM]) {
      receipts.failed({
        action: "seguridad-punto-9",
        title: "Punto 9 obligatorio",
        detail: "Hay un hallazgo de seguridad positivo. Debes indicar si se notificó a las Gerencias de Seguridad y Logística.",
      });
      steps.setStep(3);
      return;
    }

    const request = buildSaveRequest(values, security.checks, discrepancyDate);
    try {
      const saved = isEdit
        ? await discrepanciesApi.update(discrepancy.id, request)
        : await discrepanciesApi.create(Number(values.ticketId), request);
      clearEnterpriseFormDraft(draftStorageKey);
      receipts.done({
        action: "guardar-discrepancia",
        title: isEdit ? "Investigación actualizada" : "Investigación creada",
        detail: `PF-FOR-291 · ${saved.discrepancy.number}`,
      });
      const hostTicketId = Number(values.ticketId || ticketId);
      if (shouldPromptEnterpriseFormHostClose(formHostKind, hostTicketId, hostTaskId, ticketStatus, hostTaskStatus)) {
        setClosePromptFor(saved);
      } else {
        finish(saved);
      }
    } catch (err) {
      const fallback = isEdit ? "No se pudo guardar la investigación" : "No se pudo crear la investigación";
      receipts.failed({
        action: "error-discrepancia",
        title: isEdit ? "Error al guardar cambios" : "Error al crear investigación",
        detail: err instanceof ApiError ? err.message : fallback,
      });
    }
  }

  const step = steps.step;
  const title = isEdit ? `Editar ${discrepancy.number}` : null;

  const stepper = (
    <DiscrepancyStepper
      step={step}
      hasTicket={Boolean(ticketIdValue)}
      hasLines={lines.fields.length > 0}
      onSelect={steps.setStep}
    />
  );

  const stepContent =
    step === 1 ? (
      <OriginStep
        control={control}
        register={register}
        ticketIdValue={ticketIdValue}
        ticketLabel={ticket.ticketLabel}
        ticketInfo={ticket.parsedTicketInfo}
        contextCodeLabel={contextCodeLabel}
        clientName={ticket.clientName}
        ticketFieldState={errors.ticketId ? "error" : touchedFields.ticketId ? "valid" : "idle"}
        ticketError={errors.ticketId?.message}
        ticketLocked={isEdit || ticketId !== undefined}
        onSelectTicket={ticket.selectTicket}
        onClearTicket={() => {
          setValue("ticketId", "");
          ticket.clearTicket();
        }}
        discrepancyDate={discrepancyDate}
        onDateChange={setDiscrepancyDate}
        recommendedCount={recommendedProductOptions.length}
      />
    ) : step === 2 ? (
      <LinesStep
        activeIndex={lines.safeActiveIndex}
        tabs={{
          fieldIds: lines.fields.map((f) => f.id),
          lines: watchedLines,
          lineErrors: Array.isArray(errors.lines) ? errors.lines : undefined,
          isEntering: lines.motion.isEntering,
          isExiting: lines.motion.isExiting,
          onSelect: lines.setActiveLineIndex,
          onAdd: lines.addLine,
          onRemove: lines.removeLine,
        }}
        existingLines={discrepancy?.lines}
        card={{
          control,
          register,
          setValue,
          ticketClientName: ticket.clientName,
          ticketClientId: ticket.clientId,
          ticketInheritedLabel: ticket.clientName || "Buscar cliente…",
          recommendedProductOptions,
          ticketProductLabels,
          formHostKind,
        }}
        note={{ field: register("note"), value: noteValue, error: errors.note?.message }}
      />
    ) : (
      <SecurityStep
        checks={security.checks}
        anyPositive={security.anyPositive}
        onToggle={security.toggle}
        onMarkAllNegative={security.markAllNegative}
      />
    );

  const footer = (
    <DiscrepancyFormFooter
      step={step}
      isEdit={isEdit}
      isSubmitting={isSubmitting}
      canSaveDraft={Boolean(draftStorageKey)}
      missing={steps.missing}
      onPrevious={() => steps.setStep((step - 1) as DiscrepancyStep)}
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
        <DiscrepancyClosePrompt
          saved={closePromptFor}
          formHostKind={formHostKind}
          hostTaskId={hostTaskId}
          ticketId={Number(getValues("ticketId") || ticketId)}
          taskNumberLabel={ticket.scopeCode ?? ticket.derivedTicketNumber ?? "Tarea"}
          onDone={() => finish(closePromptFor)}
          onTicketStatusChanged={onTicketStatusChanged}
        />
      )}
      {saveDraftConfirmOpen ? (
        <EnterpriseFormSaveDraftConfirmModal
          open
          formCode={DISCREPANCY_FORM_CONTROL.code}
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

  // Ctrl/⌘ + Enter avanza de paso y, en el último, guarda.
  const submitRef = useSubmitHotkey<HTMLFormElement>(() => {
    if (isSubmitting) return;
    if (step < 3) void steps.next();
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

  const formElement = (wrap: (content: React.ReactNode) => React.ReactNode) => (
    <form id="discrepancy-form" ref={submitRef} onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-3 text-left">
      {wrap(stepContent)}
    </form>
  );

  if (inline) {
    return (
      <div ref={panelRef} className="plf-touch-fields rounded-xl border border-line bg-white shadow-2xs overflow-hidden">
        <DiscrepancyInlineHeader
          step={step}
          title={title ?? "Investigación de Discrepancia de Cargas"}
          showCase={Boolean(ticket.ticketLabel)}
          caseCode={ticket.derivedTicketNumber || contextCodeLabel}
          clientName={ticket.clientName}
          onBack={requestClose}
        />
        <div className="border-b border-line-soft bg-white py-3 px-4 sm:px-6">{stepper}</div>
        <div className="p-4 sm:p-6">
          {formElement((content) =>
            step === 1 ? (
              <div className="max-w-3xl mx-auto w-full py-3">{content}</div>
            ) : step === 2 ? (
              <div className="w-full -mt-2 sm:-mt-4">{content}</div>
            ) : (
              <div className="max-w-4xl mx-auto w-full py-2">{content}</div>
            ),
          )}
        </div>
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
        maxWidth={step === 1 ? "max-w-3xl" : "max-w-[96vw] 2xl:max-w-[1720px] w-full"}
        eyebrow={
          isEdit ? `Investigación #${discrepancy.id} · ${discrepancy.number}` : "PF-FOR-291 · INVESTIGACIÓN DE DISCREPANCIA"
        }
        title={title ?? "Nueva investigación de discrepancia"}
        description={MODAL_STEP_DESCRIPTIONS[step]}
        onClose={onClose}
        isExiting={isExiting}
        onRequestClose={requestClose}
        footer={<div className="flex w-full items-center justify-between gap-3">{footer}</div>}
      >
        <div className="mb-4 -mt-2 border-b border-line-soft pb-3">{stepper}</div>
        {formElement((content) => (step === 2 ? <div className="-mt-2">{content}</div> : content))}
      </Modal>
      {dialogs}
    </>
  );
}
