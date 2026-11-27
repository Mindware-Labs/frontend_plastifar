import { WizardFooter } from "../../../components/app/WizardFooter";
import type { ValidationItem } from "../../../lib/validationItems";
import type { HcaStep } from "./hcaSteps";
import { submitShortcutLabel } from "../../../lib/hotkeys";

interface HcaFormFooterProps {
  step: HcaStep;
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

/** Pie del asistente: paso actual a la izquierda; atrás/cancelar, borrador y avanzar o guardar a la derecha. */
export function HcaFormFooter(props: HcaFormFooterProps) {
  const { step } = props;

  return (
    <WizardFooter
      step={step}
      stepCount={4}
      status={
        <span className="text-[11px] text-faint select-none">
          Paso {step} de 4
          {step === 4 && (
            <span className="hidden sm:inline ml-2">
              · <kbd className="rounded border border-line bg-zinc-100 px-1 py-0.5 text-[10px] font-mono">Ctrl+Enter</kbd>{" "}
              guardar
            </span>
          )}
        </span>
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
      nextHintText="Para avanzar al siguiente paso, completa lo siguiente:"
      submit={{
        label: props.isEdit ? "Guardar cambios" : "Crear HCA",
        blockTitle: "No se puede registrar",
        hintText: "Para registrar la HCA, completa lo siguiente:",
        formId: "hca-form",
        onInvalidClick: props.onRevalidate,
        shortcutLabel: submitShortcutLabel(),
      }}
    />
  );
}
