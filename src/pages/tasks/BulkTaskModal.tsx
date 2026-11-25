import type React from "react";
import { useEffect, useRef } from "react";
import { SubmitValidationButton } from "../../components/app/SubmitValidationButton";
import { FormErrorNotice } from "../../components/ui/FormErrorNotice";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { ShortcutHint } from "../../components/ui/ShortcutHint";
import { useModalAnimation } from "../../hooks/useModalAnimation";
import { autoResizeTextarea } from "../../lib/autoResizeTextarea";
import { focusFormField } from "../../lib/validationItems";
import { BulkTaskFields } from "./bulk/BulkTaskFields";
import { bulkCopy, impactLabel, selectionLabel, type BulkModalMode } from "./bulk/bulkTaskModel";
import { useBulkTaskForm } from "./bulk/useBulkTaskForm";

export interface BulkTaskModalProps {
  mode: BulkModalMode;
  taskIds: number[];
  onClose: () => void;
  onSuccess: (updatedCount: number) => void;
}

/** Aplica una acción (asignar, prioridad, estado, completar o cancelar) a las tareas seleccionadas. */
export function BulkTaskModal({ mode, taskIds, onClose, onSuccess }: BulkTaskModalProps) {
  const { isExiting, requestClose } = useModalAnimation();
  const form = useBulkTaskForm(mode, taskIds, onSuccess);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const count = taskIds.length;
  const copy = bulkCopy(mode, Boolean(form.staffId));

  useEffect(() => {
    if (textareaRef.current) {
      autoResizeTextarea(textareaRef.current, 56);
    }
  }, [mode]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    void form.submit();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      void form.submit();
    }
  }

  return (
    <Modal
      touchFields
      maxWidth="max-w-lg"
      eyebrow={`Acción en lote · ${selectionLabel(count)}`}
      title={copy.title}
      description={copy.description}
      onClose={onClose}
      isExiting={isExiting}
      onRequestClose={requestClose}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <ShortcutHint action="para aplicar" />
          <div className="flex items-center gap-2 ml-auto">
            <Button type="button" variant="secondary" size="sm" onClick={requestClose} disabled={form.isSubmitting}>
              Cancelar
            </Button>
            <SubmitValidationButton
              formId="bulk-task-form"
              ready={form.missing.length === 0}
              busy={form.isSubmitting}
              missingItems={form.missing}
              onFocusField={focusFormField}
              variant={copy.submitVariant}
              hintText="Para aplicar la acción en lote, completa lo siguiente:"
            >
              {copy.submitLabel}
            </SubmitValidationButton>
          </div>
        </div>
      }
    >
      <form
        id="bulk-task-form"
        onSubmit={handleSubmit}
        onKeyDown={handleKeyDown}
        noValidate
        className="flex flex-col gap-3 text-left"
      >
        {form.formError && <FormErrorNotice message={form.formError} />}

        <div className="flex items-center gap-2.5 rounded-lg border border-zinc-200/80 bg-zinc-50/80 px-3 py-2 text-[12px] text-zinc-600">
          <span className="inline-flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-[5px] bg-brand-red px-1 font-heading text-[10.5px] font-bold leading-none tabular-nums text-white">
            {count}
          </span>
          <span>{impactLabel(count)}</span>
        </div>

        <BulkTaskFields mode={mode} form={form} textareaRef={textareaRef} />
      </form>
    </Modal>
  );
}
