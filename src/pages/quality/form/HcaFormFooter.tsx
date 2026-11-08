import { ChevronLeft, ChevronRight } from "lucide-react";
import { EnterpriseFormSaveDraftButton } from "../../../components/app/EnterpriseFormSaveDraftButton";
import { SubmitValidationButton } from "../../../components/app/SubmitValidationButton";
import { Button } from "../../../components/ui/Button";
import type { ValidationItem } from "../../../lib/validationItems";
import type { HcaStep } from "./hcaSteps";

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
  const ready = props.missing.length === 0;

  return (
    <>
      <span className="text-[11px] text-faint select-none">
        Paso {step} de 4
        {step === 4 && (
          <span className="hidden sm:inline ml-2">
            · <kbd className="rounded border border-zinc-200 bg-zinc-100 px-1 py-0.5 text-[10px] font-mono">Ctrl+Enter</kbd>{" "}
            guardar
          </span>
        )}
      </span>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        {step > 1 ? (
          <Button type="button" variant="secondary" size="sm" onClick={props.onPrevious}>
            <ChevronLeft className="size-3.5 shrink-0" />
            <span>Anterior</span>
          </Button>
        ) : (
          <Button type="button" variant="secondary" size="sm" onClick={props.onCancel}>
            Cancelar
          </Button>
        )}
        <EnterpriseFormSaveDraftButton visible={props.canSaveDraft} disabled={props.isSubmitting} onClick={props.onSaveDraft} />
        {step < 4 ? (
          <SubmitValidationButton
            key={`hca-next-${step}`}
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
            key="hca-submit"
            formId="hca-form"
            ready={ready}
            busy={props.isSubmitting}
            missingItems={props.missing}
            onInvalidClick={props.onRevalidate}
            onFocusField={props.onFocusField}
            blockTitle="No se puede registrar"
            hintText="Para registrar la HCA, completa lo siguiente:"
            shortcutLabel="Ctrl + ↵"
          >
            {props.isEdit ? "Guardar cambios" : "Crear HCA"}
          </SubmitValidationButton>
        )}
      </div>
    </>
  );
}
