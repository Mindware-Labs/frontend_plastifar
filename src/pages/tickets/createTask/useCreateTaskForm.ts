import { useMemo, useState } from "react";
import { useSettle } from "../../../hooks/useSettle";
import { isPastDueDate } from "../../tasks/taskSchema";
import { buildCreateTaskFormData, createTaskMissingItems, TITLE_REQUIRED } from "./createTaskModel";

/** Campos de la tarea nueva, el error a la vista y el guardado; cualquier edición borra el error. */
export function useCreateTaskForm() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedStaffId, setAssignedStaffId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settle, triggerSettle] = useSettle();

  const dueDateIsPast = dueDate !== "" && isPastDueDate(dueDate);
  const missing = useMemo(() => createTaskMissingItems(title, dueDateIsPast), [title, dueDateIsPast]);

  /** Muestra el error y sacude el diálogo. */
  const fail = (message: string) => {
    setError(message);
    triggerSettle();
  };

  function clearingError<T>(set: (value: T) => void) {
    return (value: T) => {
      set(value);
      if (error) setError(null);
    };
  }

  /** Para avanzar basta el título; devuelve si se puede seguir. */
  const validateDetail = () => {
    if (!title.trim()) {
      fail(TITLE_REQUIRED);
      return false;
    }
    setError(null);
    return true;
  };

  /** Crea la tarea; sin título vuelve al primer paso (`onMissingTitle`). */
  const save = async (onCreate: (formData: FormData) => Promise<void>, onDone: () => void, onMissingTitle: () => void) => {
    if (!title.trim()) {
      fail(TITLE_REQUIRED);
      onMissingTitle();
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await onCreate(buildCreateTaskFormData({ title, description, assignedStaffId, dueDate, evidenceFiles }));
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear la tarea");
      triggerSettle();
    } finally {
      setSaving(false);
    }
  };

  return {
    title,
    setTitle: clearingError(setTitle),
    description,
    setDescription: clearingError(setDescription),
    assignedStaffId,
    setAssignedStaffId: clearingError(setAssignedStaffId),
    dueDate,
    setDueDate: clearingError(setDueDate),
    dueDateIsPast,
    evidenceFiles,
    setEvidenceFiles,
    /** Aviso del selector de archivos: lo muestra o, si ya no aplica, limpia el error. */
    reportEvidenceError: (message: string | null) => {
      if (message) fail(message);
      else if (error) setError(null);
    },
    saving,
    error,
    settle,
    fail,
    missing,
    validateDetail,
    save,
  };
}

export type CreateTaskForm = ReturnType<typeof useCreateTaskForm>;
