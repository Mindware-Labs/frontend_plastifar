import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { EnterpriseFormCloseTicketModal } from "../../../components/app/EnterpriseFormCloseTicketModal";
import { EnterpriseFormCompleteTaskModal } from "../../../components/app/EnterpriseFormCompleteTaskModal";
import { EnterpriseFormSaveDraftButton } from "../../../components/app/EnterpriseFormSaveDraftButton";
import { SubmitValidationButton } from "../../../components/app/SubmitValidationButton";
import { Button } from "../../../components/ui/Button";
import { CLAIM_FORM_CONTROL } from "../../../lib/claims";
import type { ValidationItem } from "../../../lib/validationItems";
import type { ClaimDetail } from "../../../types/claims";
import type { ClaimStep } from "./claimSteps";

const KBD_CLASS = "rounded border border-zinc-200 bg-zinc-100 px-1 py-0.5 font-mono text-[10px] text-zinc-500";

interface ClaimFormFooterProps {
  step: ClaimStep;
  isEdit: boolean;
  isSubmitting: boolean;
  canSaveDraft: boolean;
  missing: ValidationItem[];
  onPrevious: () => void;
  onCancel: () => void;
  onSaveDraft: () => void;
  onNext: () => void;
  onRevalidate: () => void;
  onFocusField: (fieldId: string) => void;
}

/** Pie del asistente: paso actual o atajo a la izquierda; atrás/cancelar, borrador y avanzar o registrar a la derecha. */
export function ClaimFormFooter(props: ClaimFormFooterProps) {
  const { step } = props;
  const ready = props.missing.length === 0;

  return (
    <>
      {step === 5 ? (
        <span className="hidden select-none items-center gap-1 text-[11px] text-zinc-400 sm:inline-flex">
          <kbd className={KBD_CLASS}>Ctrl</kbd>
          <span>+</span>
          <kbd className={KBD_CLASS}>Enter</kbd>
          <span className="ml-0.5">para guardar</span>
        </span>
      ) : (
        <span className="text-[11.5px] text-zinc-400 select-none">Paso {step} de 5</span>
      )}

      <div className="ml-auto flex items-center gap-2">
        {step > 1 ? (
          <Button type="button" variant="secondary" size="sm" onClick={props.onPrevious}>
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Anterior</span>
          </Button>
        ) : (
          <Button type="button" variant="secondary" size="sm" onClick={props.onCancel}>
            Cancelar
          </Button>
        )}
        <EnterpriseFormSaveDraftButton visible={props.canSaveDraft} disabled={props.isSubmitting} onClick={props.onSaveDraft} />
        {step < 5 ? (
          <SubmitValidationButton
            key={`claim-next-${step}`}
            ready={ready}
            busy={props.isSubmitting}
            missingItems={props.missing}
            onSubmit={props.onNext}
            onInvalidClick={props.onRevalidate}
            onFocusField={props.onFocusField}
            blockTitle="No se puede continuar"
            hintText="Para avanzar al siguiente paso, completa lo siguiente:"
            shortcutLabel={null}
          >
            <span>Siguiente paso</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </SubmitValidationButton>
        ) : (
          <SubmitValidationButton
            formId="claim-form"
            ready={ready}
            busy={props.isSubmitting}
            missingItems={props.missing}
            onInvalidClick={props.onRevalidate}
            onFocusField={props.onFocusField}
            blockTitle="No se puede registrar"
            hintText="Para registrar la reclamación, completa lo siguiente:"
            shortcutLabel="Ctrl + ↵"
          >
            {props.isEdit ? "Guardar cambios" : "Registrar reclamación"}
          </SubmitValidationButton>
        )}
      </div>
    </>
  );
}

interface ClaimInlineHeaderProps {
  stepHint: string;
  title: string;
  /** «CÓDIGO · asunto» del caso; se muestra solo el código. */
  fixedTicketLabel: string | undefined;
  onBack: () => void;
}

/** Cabecera del formulario en modo página: volver, formato, paso y código del caso. */
export function ClaimInlineHeader({ stepHint, title, fixedTicketLabel, onBack }: ClaimInlineHeaderProps) {
  return (
    <div className="border-b border-zinc-200/80 bg-white px-4 py-3 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50/60 text-zinc-600 shadow-2xs transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus:outline-hidden"
            title="Volver a formularios"
            aria-label="Volver a formularios"
          >
            <ArrowLeft className="size-4 text-zinc-600" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-brand-red/20 bg-brand-red/10 px-1.5 py-0.5 font-heading text-[10px] font-bold uppercase tracking-wider text-brand-red">
                {CLAIM_FORM_CONTROL.code}
              </span>
              <span className="text-xs text-zinc-500">{stepHint}</span>
            </div>
            <h2 className="mt-0.5 truncate font-heading text-base font-bold leading-tight text-zinc-900 sm:text-lg">{title}</h2>
          </div>
        </div>
        {fixedTicketLabel && (
          <div className="hidden shrink-0 items-center gap-2 rounded-lg border border-zinc-200/90 bg-zinc-50/70 px-3 py-1.5 text-xs text-zinc-700 shadow-2xs sm:flex">
            <span className="font-semibold text-zinc-500">Caso</span>
            <span className="max-w-[220px] truncate font-mono font-bold">{fixedTicketLabel.split(" · ")[0]}</span>
          </div>
        )}
      </div>
    </div>
  );
}

interface ClaimClosePromptProps {
  saved: ClaimDetail;
  formHostKind: "ticket" | "task";
  hostTaskId: number | undefined;
  ticketId: number;
  /** Código visible del caso (en tareas, el de la tarea). */
  caseCode: string;
  onDone: () => void;
  onTicketStatusChanged: (() => void) | undefined;
}

/** Tras guardar: ofrece completar la tarea anfitriona o cerrar el ticket con su veredicto. */
export function ClaimClosePrompt({ saved, formHostKind, hostTaskId, ticketId, caseCode, onDone, onTicketStatusChanged }: ClaimClosePromptProps) {
  const ticketNumber = saved.claim.ticketNumber;
  const recordNumber = formHostKind === "task" ? caseCode : ticketNumber;

  if (formHostKind === "task" && hostTaskId) {
    return (
      <EnterpriseFormCompleteTaskModal
        open
        taskId={hostTaskId}
        taskNumber={caseCode}
        formCode={CLAIM_FORM_CONTROL.code}
        recordNumber={recordNumber}
        defaultComment={`Completada tras registrar reclamación ${CLAIM_FORM_CONTROL.code} · ${recordNumber}`}
        onClose={onDone}
        onSuccess={() => onTicketStatusChanged?.()}
      />
    );
  }

  return (
    <EnterpriseFormCloseTicketModal
      open
      ticketId={ticketId}
      formCode={CLAIM_FORM_CONTROL.code}
      recordNumber={recordNumber}
      descriptionText="La reclamación quedó registrada correctamente. Puedes dar por concluido y cerrar este ticket indicando el veredicto oficial y el comentario de resolución."
      defaultReason={`Cerrado tras registrar reclamación ${CLAIM_FORM_CONTROL.code} · ${ticketNumber}`}
      receiptDetail={`El ticket quedó solucionado tras la reclamación ${ticketNumber}.`}
      onClose={onDone}
      onSuccess={() => onTicketStatusChanged?.()}
      onTicketStatusChanged={onTicketStatusChanged}
    />
  );
}
