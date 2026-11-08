import { ChevronLeft, ChevronRight } from "lucide-react";
import { EnterpriseFormSaveDraftButton } from "../../../components/app/EnterpriseFormSaveDraftButton";
import { SubmitValidationButton } from "../../../components/app/SubmitValidationButton";
import { Button } from "../../../components/ui/Button";
import type { ValidationItem } from "../../../lib/validationItems";
import { WITHDRAWAL_STEPS } from "./withdrawalOptions";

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
  const isLastStep = step >= WITHDRAWAL_STEPS.length;

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <span className="text-[11.5px] text-faint select-none">
        Paso {step} de {WITHDRAWAL_STEPS.length}
      </span>
      <div className="ml-auto flex items-center gap-2">
        {step > 1 ? (
          <Button type="button" variant="secondary" size="sm" onClick={onPrev} disabled={saving}>
            <ChevronLeft className="size-3.5" />
            <span>Anterior</span>
          </Button>
        ) : (
          <Button type="button" variant="secondary" size="sm" onClick={onCancel} disabled={saving}>
            Cancelar
          </Button>
        )}
        <EnterpriseFormSaveDraftButton visible={showSaveDraft} disabled={saving} onClick={onSaveDraft} />
        {!isLastStep ? (
          <SubmitValidationButton
            ready={missing.length === 0}
            busy={saving}
            missingItems={missing}
            onSubmit={onNext}
            onInvalidClick={onInvalidNext}
            onFocusField={onFocusField}
            blockTitle="No se puede continuar"
            hintText="Para avanzar, completa lo siguiente:"
            shortcutLabel={null}
          >
            <span>Siguiente paso</span>
            <ChevronRight className="size-3.5" />
          </SubmitValidationButton>
        ) : (
          <SubmitValidationButton
            ready={missing.length === 0}
            busy={saving}
            missingItems={missing}
            onSubmit={onSubmit}
            onInvalidClick={onInvalidSubmit}
            onFocusField={onFocusField}
            blockTitle="No se puede emitir"
            hintText="Para emitir la solicitud, completa lo siguiente:"
            shortcutLabel={null}
          >
            {isEditing ? "Guardar cambios" : "Emitir solicitud"}
          </SubmitValidationButton>
        )}
      </div>
    </div>
  );
}
