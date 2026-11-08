import { Check, Clock, X } from "lucide-react";
import { SubmitValidationButton } from "../../../../components/app/SubmitValidationButton";
import { Button } from "../../../../components/ui/Button";
import { focusFormField } from "../../../../lib/validationItems";
import { ShortcutHint } from "../../../../components/ui/ShortcutHint";
import { CONFIRM_FORM_ID } from "./CommentStep";
import type { TicketStatusUpdateFlow } from "./useTicketStatusUpdate";
import { VERDICT_STEP_FORM_ID } from "./VerdictStep";

const CONTINUE_HINT = "Para continuar, completa lo siguiente:";

/** Pie del diálogo: botones de cada paso, o solo «Entendido» tras guardar. */
export function UpdateStatusFooter({ flow }: { flow: TicketStatusUpdateFlow }) {
  const tone = flow.error ? "ink" : "primary";

  if (flow.success) {
    return (
      <Button key="btn-status-success-close" type="button" size="sm" variant="primary" onClick={flow.requestDismiss}>
        Entendido
      </Button>
    );
  }

  if (flow.step === 1) {
    return (
      <div key="status-step-1" className="animate-plf-header-fade flex items-center justify-end gap-2">
        <Button key="btn-status-cancel" type="button" variant="secondary" size="sm" onClick={flow.requestDismiss}>
          Cancelar
        </Button>
        <SubmitValidationButton
          key="btn-status-continue"
          ready={flow.missing.step1.length === 0}
          missingItems={flow.missing.step1}
          onSubmit={() => flow.continueFromStep1()}
          onFocusField={focusFormField}
          tone={tone}
          toneLabel={flow.error}
          hintText={CONTINUE_HINT}
        >
          Continuar
        </SubmitValidationButton>
      </div>
    );
  }

  if (flow.category === "veredicto" && flow.step === 2) {
    return (
      <div key="status-step-2-verdict" className="animate-plf-header-fade flex items-center justify-end gap-2">
        <BackButton key="btn-status-back-1" flow={flow} to={1} />
        <SubmitValidationButton
          key="btn-status-continue-step2"
          formId={VERDICT_STEP_FORM_ID}
          ready={flow.missing.verdict.length === 0}
          missingItems={flow.missing.verdict}
          onFocusField={focusFormField}
          tone={tone}
          toneLabel={flow.error}
          hintText={CONTINUE_HINT}
        >
          Continuar
        </SubmitValidationButton>
      </div>
    );
  }

  if (flow.category === "veredicto" && flow.step === 3) {
    return (
      <div key="status-step-3-verdict" className="animate-plf-header-fade flex w-full items-center justify-between gap-3">
        <ShortcutHint action="para completar" />
        <div className="flex items-center gap-2 ml-auto">
          <BackButton key="btn-status-back-2" flow={flow} to={2} />
          <SubmitValidationButton
            key="btn-status-confirm-verdict"
            formId={CONFIRM_FORM_ID}
            ready={flow.missing.closing.length === 0}
            busy={flow.transitioning}
            missingItems={flow.missing.closing}
            onFocusField={focusFormField}
            tone={tone}
            toneLabel={flow.error}
            hintText="Para completar el ticket, completa lo siguiente:"
            className={flow.error ? "" : "bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white"}
          >
            <Check className="h-3.5 w-3.5" />
            Completar ticket
          </SubmitValidationButton>
        </div>
      </div>
    );
  }

  const verb = flow.category === "cancelar" ? "cancelar" : flow.category === "pausar" ? "pausar" : "confirmar";
  return (
    <div key="status-step-2-other" className="animate-plf-header-fade flex w-full items-center justify-between gap-3">
      <ShortcutHint action={`para ${verb}`} />
      <div className="flex items-center gap-2 ml-auto">
        <BackButton key="btn-status-back-other" flow={flow} to={1} />
        <SubmitValidationButton
          key="btn-status-confirm-other"
          formId={CONFIRM_FORM_ID}
          ready={flow.missing.reason.length === 0}
          busy={flow.transitioning}
          missingItems={flow.missing.reason}
          onFocusField={focusFormField}
          variant={flow.category === "cancelar" ? "danger" : "primary"}
          tone={tone}
          toneLabel={flow.error}
          hintText="Para confirmar el cambio, completa lo siguiente:"
        >
          {flow.category === "pausar" ? (
            <>
              <Clock className="h-3.5 w-3.5" />
              Pausar ticket
            </>
          ) : flow.category === "cancelar" ? (
            <>
              <X className="h-3.5 w-3.5" />
              Cancelar ticket
            </>
          ) : (
            "Confirmar"
          )}
        </SubmitValidationButton>
      </div>
    </div>
  );
}

function BackButton({ flow, to }: { flow: TicketStatusUpdateFlow; to: 1 | 2 }) {
  return (
    <Button type="button" variant="secondary" size="sm" disabled={flow.transitioning} onClick={() => flow.goBack(to)}>
      Atrás
    </Button>
  );
}
