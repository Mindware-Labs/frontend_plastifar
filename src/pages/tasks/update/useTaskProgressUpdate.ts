import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ApiError } from "../../../api/client";
import { tasksApi } from "../../../api/tasks";
import type { TaskDetail } from "../../../types/tasks";
import { taskDetailToUpdateRequest, taskProgressUpdateSchema, type TaskProgressUpdateValues } from "../taskSchema";
import { attachmentsFormData, openStatusOf, progressMissingItems } from "./taskUpdateModel";

/** Avance de la tarea: nota obligatoria, cambio de estado opcional y adjuntos; al guardar trae la tarea actualizada. */
export function useTaskProgressUpdate(
  task: TaskDetail,
  onSaved: (saved: TaskDetail) => void,
  setFormError: (message: string | null) => void,
) {
  const [files, setFiles] = useState<File[]>([]);
  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TaskProgressUpdateValues>({
    resolver: zodResolver(taskProgressUpdateSchema),
    mode: "onTouched",
    defaultValues: { note: "", status: openStatusOf(task.status) },
  });

  const note = useWatch({ control, name: "note" }) ?? "";
  const missing = useMemo(() => progressMissingItems(note), [note]);

  async function save(values: TaskProgressUpdateValues) {
    setFormError(null);
    try {
      await tasksApi.comment(task.id, values.note.trim());

      if (values.status !== task.status) {
        await tasksApi.update(task.id, taskDetailToUpdateRequest(task, values.status));
      }

      if (files.length > 0) {
        await tasksApi.addAttachments(task.id, attachmentsFormData(files));
      }

      onSaved(await tasksApi.get(task.id));
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "No se pudo registrar el avance");
    }
  }

  return { control, register, submit: handleSubmit(save), errors, isSubmitting, note, missing, files, setFiles };
}

export type TaskProgressUpdate = ReturnType<typeof useTaskProgressUpdate>;
