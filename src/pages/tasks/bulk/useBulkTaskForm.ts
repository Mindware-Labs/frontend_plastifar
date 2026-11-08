import { useMemo, useState } from "react";
import { useReceipts } from "../../../context/useReceipts";
import type { TaskPriority } from "../../../types/tasks";
import {
  bulkFieldError,
  bulkMissingItems,
  bulkReceipt,
  reasonIsLongEnough,
  type BulkModalMode,
  type BulkTaskStatus,
  type BulkTaskValues,
} from "./bulkTaskModel";
import { runBulkTaskAction } from "./runBulkTaskAction";

/** Campos de la acción en lote, sus errores y la aplicación sobre las tareas seleccionadas. */
export function useBulkTaskForm(mode: BulkModalMode, taskIds: number[], onSuccess: (updatedCount: number) => void) {
  const receipts = useReceipts();
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [staffId, setStaffId] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Normal");
  const [status, setStatus] = useState<BulkTaskStatus>("EnProgreso");
  const [comment, setComment] = useState("");
  const [reason, setReason] = useState("");

  const missing = useMemo(() => bulkMissingItems(mode, comment, reason), [mode, comment, reason]);

  async function submit() {
    setFormError(null);
    setFieldError(null);

    if (taskIds.length === 0) {
      setFormError("No hay tareas seleccionadas para procesar.");
      return;
    }

    const problem = bulkFieldError(mode, comment, reason);
    if (problem) {
      setFieldError(problem);
      return;
    }

    const values: BulkTaskValues = { staffId, priority, status, comment, reason };
    try {
      setIsSubmitting(true);
      const updatedCount = await runBulkTaskAction(mode, taskIds, values);
      receipts.done(bulkReceipt(mode, updatedCount, values));
      onSuccess(updatedCount);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Ocurrió un error inesperado al procesar las tareas.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    staffId,
    setStaffId,
    priority,
    setPriority,
    status,
    setStatus,
    comment,
    /** El aviso del campo se va en cuanto hay comentario. */
    changeComment: (value: string) => {
      setComment(value);
      if (fieldError && value.trim().length > 0) setFieldError(null);
    },
    reason,
    /** El aviso del campo se va cuando el motivo llega al mínimo. */
    changeReason: (value: string) => {
      setReason(value);
      if (fieldError && reasonIsLongEnough(value)) setFieldError(null);
    },
    formError,
    fieldError,
    isSubmitting,
    missing,
    submit,
  };
}

export type BulkTaskForm = ReturnType<typeof useBulkTaskForm>;
