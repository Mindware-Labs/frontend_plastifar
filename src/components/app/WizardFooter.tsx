import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import type { ValidationItem } from "../../lib/validationItems";
import { Button } from "../ui/Button";
import { EnterpriseFormSaveDraftButton } from "./EnterpriseFormSaveDraftButton";
import { SubmitValidationButton } from "./SubmitValidationButton";

interface WizardFooterProps {
  step: number;
  stepCount: number;
  /** Lo de la izquierda: el paso actual o el atajo para guardar. */
  status: ReactNode;
  busy: boolean;
  /** Bloquea «Anterior» y «Cancelar» mientras guarda. */
  lockNavigationWhileBusy?: boolean;
  canSaveDraft: boolean;
  missing: ValidationItem[];
  onPrevious: () => void;
  onCancel: () => void;
  onSaveDraft: () => void;
  onNext: () => void;
  onInvalidNext: () => void;
  onFocusField: (fieldId: string) => void;
  /** Aviso de lo que falta para avanzar. */
  nextHintText: string;
  /** Botón del último paso: emite el formulario por `formId` o con `onSubmit`. */
  submit: {
    label: string;
    blockTitle: string;
    hintText: string;
    onInvalidClick: () => void;
    formId?: string;
    onSubmit?: () => void;
    shortcutLabel?: string | null;
  };
}

/** Pie del asistente: estado a la izquierda; atrás/cancelar, borrador y avanzar o guardar a la derecha. */
export function WizardFooter({
  step,
  stepCount,
  status,
  busy,
  lockNavigationWhileBusy = false,
  canSaveDraft,
  missing,
  onPrevious,
  onCancel,
  onSaveDraft,
  onNext,
  onInvalidNext,
  onFocusField,
  nextHintText,
  submit,
}: WizardFooterProps) {
  const ready = missing.length === 0;
  const navigationDisabled = lockNavigationWhileBusy && busy;

  return (
    <>
      {status}
      <div className="ml-auto flex shrink-0 items-center gap-2 max-sm:w-full max-sm:flex-wrap max-sm:justify-end">
        {step > 1 ? (
          <Button key="wizard-prev" type="button" variant="secondary" size="sm" onClick={onPrevious} disabled={navigationDisabled}>
            <ChevronLeft className="size-3.5 shrink-0" />
            <span>Anterior</span>
          </Button>
        ) : (
          <Button key="wizard-cancel" type="button" variant="secondary" size="sm" onClick={onCancel} disabled={navigationDisabled}>
            Cancelar
          </Button>
        )}
        <EnterpriseFormSaveDraftButton visible={canSaveDraft} disabled={busy} onClick={onSaveDraft} />
        {step < stepCount ? (
          <SubmitValidationButton
            key="wizard-next"
            ready={ready}
            busy={busy}
            missingItems={missing}
            onSubmit={onNext}
            onInvalidClick={onInvalidNext}
            onFocusField={onFocusField}
            blockTitle="No se puede continuar"
            hintText={nextHintText}
            shortcutLabel={null}
          >
            <span>Siguiente paso</span>
            <ChevronRight className="size-3.5 shrink-0" />
          </SubmitValidationButton>
        ) : (
          <SubmitValidationButton
            key="wizard-submit"
            formId={submit.formId}
            ready={ready}
            busy={busy}
            missingItems={missing}
            onSubmit={submit.onSubmit}
            onInvalidClick={submit.onInvalidClick}
            onFocusField={onFocusField}
            blockTitle={submit.blockTitle}
            hintText={submit.hintText}
            shortcutLabel={submit.shortcutLabel ?? null}
          >
            {submit.label}
          </SubmitValidationButton>
        )}
      </div>
    </>
  );
}
