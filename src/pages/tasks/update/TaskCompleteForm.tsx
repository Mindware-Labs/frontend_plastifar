import type React from "react";
import { TaskEvidenceUpload } from "../../../components/app/TaskEvidenceUpload";
import { TextAreaField } from "../../../components/ui/Field";
import { TaskFormDivider } from "../TaskFormDivider";
import { NoteLengthHint } from "./NoteLengthHint";
import type { TaskCompletion } from "./useTaskCompletion";

interface TaskCompleteFormProps {
  completion: TaskCompletion;
  onKeyDown: (event: React.KeyboardEvent<HTMLFormElement>) => void;
  onReportError: (message: string | null) => void;
}

/** Comentario de cierre y evidencias opcionales. */
export function TaskCompleteForm({ completion, onKeyDown, onReportError }: TaskCompleteFormProps) {
  return (
    <form id="task-complete-form" onSubmit={completion.submit} onKeyDown={onKeyDown} noValidate className="flex flex-col gap-3">
      <TaskFormDivider title="Resolución" />

      <TextAreaField
        id="task-complete-comment"
        label="Comentario de cierre"
        required
        autoGrow
        minHeightPx={52}
        maxLength={4000}
        placeholder="Escribe qué se ejecutó, el resultado obtenido y cómo quedó la tarea…"
        className="text-[12.5px] py-2 leading-relaxed [field-sizing:content]"
        error={completion.errors.comment?.message}
        hint={completion.comment.length > 0 ? <NoteLengthHint length={completion.comment.length} /> : undefined}
        {...completion.register("comment")}
      />

      <TaskFormDivider title="Evidencias y respaldos" />

      <TaskEvidenceUpload
        files={completion.files}
        onFilesChange={completion.setFiles}
        onReportError={onReportError}
        label="Evidencias (opcional)"
        dropzoneTitle="Adjuntar archivos"
        dropzoneHint="Máx. 10 MB por archivo"
      />
    </form>
  );
}
