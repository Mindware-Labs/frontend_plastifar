import { ArrowLeft, ArrowRight, Plus } from "lucide-react";
import { SubmitValidationButton } from "../../../components/app/SubmitValidationButton";
import { Button } from "../../../components/ui/Button";
import { ShortcutHint } from "../../../components/ui/ShortcutHint";
import { focusFormField, type ValidationItem } from "../../../lib/validationItems";
import type { CreateTaskStep } from "./createTaskModel";

interface CreateTaskFooterProps {
  step: CreateTaskStep;
  saving: boolean;
  error: string | null;
  missing: ValidationItem[];
  onCancel: () => void;
  onBack: () => void;
  onContinue: () => void;
  onCreate: () => void;
}

/** Primer paso: cancelar o continuar; segundo: volver o crear. */
export function CreateTaskFooter({ step, saving, error, missing, onCancel, onBack, onContinue, onCreate }: CreateTaskFooterProps) {
  const ready = missing.length === 0;

  return (
    <div className="flex w-full items-center justify-between gap-3">
      <ShortcutHint action="para guardar" />
      <div className="flex items-center gap-2 ml-auto">
        {step === 0 ? (
          <Button type="button" variant="secondary" size="sm" onClick={onCancel} disabled={saving}>
            Cancelar
          </Button>
        ) : (
          <Button type="button" variant="secondary" size="sm" onClick={onBack} disabled={saving}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Atrás
          </Button>
        )}
        {step === 0 ? (
          <SubmitValidationButton
            ready={ready}
            busy={false}
            missingItems={missing}
            onSubmit={onContinue}
            onFocusField={focusFormField}
            tone={error ? "ink" : "primary"}
            toneLabel={error}
            hintText="Para continuar, completa lo siguiente:"
          >
            Continuar
            <ArrowRight className="h-3.5 w-3.5" />
          </SubmitValidationButton>
        ) : (
          <SubmitValidationButton
            ready={ready}
            busy={saving}
            missingItems={missing}
            onSubmit={onCreate}
            onFocusField={focusFormField}
            tone={error ? "ink" : "primary"}
            toneLabel={error}
            hintText="Para crear la tarea en el ticket, completa lo siguiente:"
          >
            <Plus className="h-3.5 w-3.5" />
            {saving ? "Creando tarea..." : "Crear tarea"}
          </SubmitValidationButton>
        )}
      </div>
    </div>
  );
}
