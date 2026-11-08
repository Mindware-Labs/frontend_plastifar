import { SubmitValidationButton } from "../../../components/app/SubmitValidationButton";
import { Button } from "../../../components/ui/Button";
import { ShortcutHint } from "../../../components/ui/ShortcutHint";
import { focusFormField, type ValidationItem } from "../../../lib/validationItems";
import type { TaskUpdateMode } from "./taskUpdateModel";

interface TaskUpdateFooterProps {
  mode: TaskUpdateMode;
  /** Algún formulario se está guardando: no se puede cancelar a mitad. */
  busy: boolean;
  progress: { isSubmitting: boolean; missing: ValidationItem[] };
  completion: { isSubmitting: boolean; missing: ValidationItem[] };
  onCancel: () => void;
}

/** Cancelar y el botón del modo activo; completar va en verde. */
export function TaskUpdateFooter({ mode, busy, progress, completion, onCancel }: TaskUpdateFooterProps) {
  return (
    <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <ShortcutHint action={mode === "complete" ? "para completar" : "para guardar"} />
      <div className="flex items-center gap-2 ml-auto w-full sm:w-auto justify-end">
        <Button type="button" variant="secondary" size="sm" onClick={onCancel} disabled={busy}>
          Cancelar
        </Button>
        {mode === "progress" ? (
          <SubmitValidationButton
            formId="task-progress-form"
            ready={progress.missing.length === 0}
            busy={progress.isSubmitting}
            missingItems={progress.missing}
            onFocusField={focusFormField}
            hintText="Para registrar el avance, completa lo siguiente:"
          >
            Guardar avance
          </SubmitValidationButton>
        ) : (
          <SubmitValidationButton
            formId="task-complete-form"
            ready={completion.missing.length === 0}
            busy={completion.isSubmitting}
            missingItems={completion.missing}
            onFocusField={focusFormField}
            hintText="Para completar la tarea, completa lo siguiente:"
            className="bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white border-emerald-600"
          >
            Completar tarea
          </SubmitValidationButton>
        )}
      </div>
    </div>
  );
}
