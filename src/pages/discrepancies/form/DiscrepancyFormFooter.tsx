import { WizardFooter } from "../../../components/app/WizardFooter";
import type { ValidationItem } from "../../../lib/validationItems";
import type { DiscrepancyStep } from "./useDiscrepancyDraft";
import { submitShortcutLabel } from "../../../lib/hotkeys";

const KBD_CLASS = "rounded border border-line bg-zinc-100 px-1 py-0.5 text-[10px] font-mono text-faint";

interface DiscrepancyFormFooterProps {
  step: DiscrepancyStep;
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

/** Pie del asistente: paso actual a la izquierda; atrás/cancelar, borrador y avanzar o crear a la derecha. */
export function DiscrepancyFormFooter(props: DiscrepancyFormFooterProps) {
  const { step } = props;

  return (
    <WizardFooter
      step={step}
      stepCount={3}
      status={
        step === 3 ? (
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-faint select-none">
            <kbd className={KBD_CLASS}>Ctrl</kbd>
            <span>+</span>
            <kbd className={KBD_CLASS}>Enter</kbd>
            <span className="ml-0.5">para finalizar</span>
          </span>
        ) : (
          <span className="text-[11.5px] text-faint">Paso {step} de 3</span>
        )
      }
      busy={props.isSubmitting}
      canSaveDraft={props.canSaveDraft}
      missing={props.missing}
      onPrevious={props.onPrevious}
      onCancel={props.onCancel}
      onSaveDraft={props.onSaveDraft}
      onNext={props.onNext}
      onInvalidNext={props.onRevalidate}
      onFocusField={props.onFocusField}
      nextHintText="Para avanzar, completa lo siguiente:"
      submit={{
        label: props.isEdit ? "Guardar cambios" : "Crear investigación",
        blockTitle: "No se puede crear",
        hintText: "Para registrar la investigación, completa lo siguiente:",
        formId: "discrepancy-form",
        onInvalidClick: props.onRevalidate,
        shortcutLabel: submitShortcutLabel(),
      }}
    />
  );
}
