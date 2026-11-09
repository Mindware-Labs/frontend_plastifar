import { SubmitValidationButton } from "../../../components/app/SubmitValidationButton";
import { Button } from "../../../components/ui/Button";
import { focusFormField, type ValidationItem } from "../../../lib/validationItems";

interface SlaModalFooterProps {
  isEdit: boolean;
  missingItems: ValidationItem[];
  isSubmitting: boolean;
  onCancel: () => void;
}

export function SlaModalFooter({ isEdit, missingItems, isSubmitting, onCancel }: SlaModalFooterProps) {
  return (
    <div className="flex w-full items-center justify-between gap-3">
      <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-faint select-none">
        <kbd className="rounded border border-zinc-200 bg-zinc-100 px-1 py-0.5 text-[10px] font-mono text-zinc-500">
          Ctrl
        </kbd>
        <span>+</span>
        <kbd className="rounded border border-zinc-200 bg-zinc-100 px-1 py-0.5 text-[10px] font-mono text-zinc-500">
          Enter
        </kbd>
        <span className="ml-0.5">para guardar</span>
      </span>
      <div className="flex items-center gap-2 ml-auto">
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
          Cancelar
        </Button>
        <SubmitValidationButton
          formId="sla-form"
          ready={missingItems.length === 0}
          busy={isSubmitting}
          missingItems={missingItems}
          onFocusField={focusFormField}
          hintText="Para guardar la política SLA, completa lo siguiente:"
        >
          {isEdit ? "Guardar cambios" : "Crear política"}
        </SubmitValidationButton>
      </div>
    </div>
  );
}
