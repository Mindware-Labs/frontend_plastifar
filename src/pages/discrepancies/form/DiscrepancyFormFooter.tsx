import { ChevronLeft, ChevronRight } from "lucide-react";
import { EnterpriseFormSaveDraftButton } from "../../../components/app/EnterpriseFormSaveDraftButton";
import { SubmitValidationButton } from "../../../components/app/SubmitValidationButton";
import { Button } from "../../../components/ui/Button";
import type { ValidationItem } from "../../../lib/validationItems";
import type { DiscrepancyStep } from "./useDiscrepancyDraft";

const KBD_CLASS = "rounded border border-zinc-200 bg-zinc-100 px-1 py-0.5 text-[10px] font-mono text-zinc-500";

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
  const ready = props.missing.length === 0;

  return (
    <>
      {step === 3 ? (
        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-faint select-none">
          <kbd className={KBD_CLASS}>Ctrl</kbd>
          <span>+</span>
          <kbd className={KBD_CLASS}>Enter</kbd>
          <span className="ml-0.5">para finalizar</span>
        </span>
      ) : (
        <span className="text-[11.5px] text-faint">Paso {step} de 3</span>
      )}

      <div className="flex items-center gap-2 ml-auto">
        {step > 1 ? (
          <Button key="btn-prev-step" type="button" variant="secondary" size="sm" onClick={props.onPrevious}>
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Anterior</span>
          </Button>
        ) : (
          <Button key="btn-cancel-modal" type="button" variant="secondary" size="sm" onClick={props.onCancel}>
            Cancelar
          </Button>
        )}

        <EnterpriseFormSaveDraftButton visible={props.canSaveDraft} disabled={props.isSubmitting} onClick={props.onSaveDraft} />

        {step < 3 ? (
          <SubmitValidationButton
            key={`btn-next-step-${step}`}
            ready={ready}
            busy={props.isSubmitting}
            missingItems={props.missing}
            onSubmit={props.onNext}
            onInvalidClick={props.onRevalidate}
            onFocusField={props.onFocusField}
            blockTitle="No se puede continuar"
            hintText="Para avanzar, completa lo siguiente:"
            shortcutLabel={null}
          >
            <span>Siguiente paso</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </SubmitValidationButton>
        ) : (
          <SubmitValidationButton
            key="btn-submit-discrepancy"
            formId="discrepancy-form"
            ready={ready}
            busy={props.isSubmitting}
            missingItems={props.missing}
            onInvalidClick={props.onRevalidate}
            onFocusField={props.onFocusField}
            blockTitle="No se puede crear"
            hintText="Para registrar la investigación, completa lo siguiente:"
            shortcutLabel={null}
          >
            {props.isEdit ? "Guardar cambios" : "Crear investigación"}
          </SubmitValidationButton>
        )}
      </div>
    </>
  );
}
