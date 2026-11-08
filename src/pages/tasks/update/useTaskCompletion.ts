import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ApiError } from "../../../api/client";
import { tasksApi } from "../../../api/tasks";
import type { TaskDetail } from "../../../types/tasks";
import { taskCommentSchema } from "../taskSchema";
import { completeMissingItems, completionFormData } from "./taskUpdateModel";

/** Cierre de la tarea con comentario obligatorio y evidencias opcionales. */
export function useTaskCompletion(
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
  } = useForm<{ comment: string }>({
    resolver: zodResolver(taskCommentSchema),
    mode: "onTouched",
    defaultValues: { comment: "" },
  });

  const comment = useWatch({ control, name: "comment" }) ?? "";
  const missing = useMemo(() => completeMissingItems(comment), [comment]);

  async function save(values: { comment: string }) {
    setFormError(null);
    const form = completionFormData(values.comment, files);
    try {
      onSaved(await tasksApi.complete(task.id, form));
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "No se pudo completar la tarea");
    }
  }

  return { register, submit: handleSubmit(save), errors, isSubmitting, comment, missing, files, setFiles };
}

export type TaskCompletion = ReturnType<typeof useTaskCompletion>;
