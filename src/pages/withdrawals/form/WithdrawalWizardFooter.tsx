import { WizardFooter } from "../../../components/app/WizardFooter";
import type { ValidationItem } from "../../../lib/validationItems";
import { WITHDRAWAL_STEPS } from "./withdrawalOptions";
import { submitShortcutLabel } from "../../../lib/hotkeys";

interface WithdrawalWizardFooterProps {
  step: number;
  saving: boolean;
  isEditing: boolean;
  showSaveDraft: boolean;
  missing: ValidationItem[];
  onPrev: () => void;
  onCancel: () => void;
  onSaveDraft: () => void;
  onNext: () => void;
  onInvalidNext: () => void;
  onSubmit: () => void;
  onInvalidSubmit: () => void;
  onFocusField: (fieldId: string) => void;
}

/** Pie del asistente: volver o cancelar, guardar borrador y avanzar o emitir con lo que falte a la vista. */
export function WithdrawalWizardFooter({
  step,
  saving,
  isEditing,
  showSaveDraft,
  missing,
  onPrev,
  onCancel,
  onSaveDraft,
  onNext,
  onInvalidNext,
  onSubmit,
  onInvalidSubmit,
  onFocusField,
}: WithdrawalWizardFooterProps) {
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <WizardFooter
        step={step}
        stepCount={WITHDRAWAL_STEPS.length}
        status={
          <span className="text-[11.5px] text-faint select-none">
            Paso {step} de {WITHDRAWAL_STEPS.length}
          </span>
        }
        busy={saving}
        lockNavigationWhileBusy
        canSaveDraft={showSaveDraft}
        missing={missing}
        onPrevious={onPrev}
        onCancel={onCancel}
        onSaveDraft={onSaveDraft}
        onNext={onNext}
        onInvalidNext={onInvalidNext}
        onFocusField={onFocusField}
        nextHintText="Para avanzar, completa lo siguiente:"
        submit={{
          label: isEditing ? "Guardar cambios" : "Emitir solicitud",
          blockTitle: "No se puede emitir",
          hintText: "Para emitir la solicitud, completa lo siguiente:",
          onSubmit,
          onInvalidClick: onInvalidSubmit,
          shortcutLabel: submitShortcutLabel(),
        }}
      />
    </div>
  );
}
