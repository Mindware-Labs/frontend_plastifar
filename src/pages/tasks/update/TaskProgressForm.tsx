import type React from "react";
import { Controller } from "react-hook-form";
import { TaskEvidenceUpload } from "../../../components/app/TaskEvidenceUpload";
import { SelectField, TextAreaField } from "../../../components/ui/Field";
import { TASK_STATUS_EDIT_OPTIONS } from "../taskCells";
import { NoteLengthHint } from "./NoteLengthHint";
import type { TaskProgressUpdate } from "./useTaskProgressUpdate";

interface TaskProgressFormProps {
  progress: TaskProgressUpdate;
  canEdit: boolean;
  onKeyDown: (event: React.KeyboardEvent<HTMLFormElement>) => void;
  onReportError: (message: string | null) => void;
}

/** Qué se hizo; el estado y los adjuntos solo para quien puede editar la tarea. */
export function TaskProgressForm({ progress, canEdit, onKeyDown, onReportError }: TaskProgressFormProps) {
  return (
    <form id="task-progress-form" onSubmit={progress.submit} onKeyDown={onKeyDown} noValidate className="flex flex-col gap-3">
      {canEdit && (
        <Controller
          control={progress.control}
          name="status"
          render={({ field }) => (
            <SelectField
              id="task-update-status"
              size="sm"
              label="Estado de la tarea"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              options={TASK_STATUS_EDIT_OPTIONS}
            />
          )}
        />
      )}

      <TextAreaField
        id="task-update-note"
        label="Qué hiciste o qué quedó pendiente"
        required
        autoGrow
        minHeightPx={52}
        maxLength={4000}
        placeholder="Ej.: Envié correo pidiendo el número de lote; quedo a la espera de respuesta antes del viernes…"
        className="text-[12.5px] py-2 leading-relaxed [field-sizing:content]"
        error={progress.errors.note?.message}
        hint={progress.note.length > 0 ? <NoteLengthHint length={progress.note.length} /> : undefined}
        {...progress.register("note")}
      />

      {canEdit && (
        <TaskEvidenceUpload
          files={progress.files}
          onFilesChange={progress.setFiles}
          onReportError={onReportError}
          label="Adjuntos (opcional)"
          dropzoneTitle="Adjuntar archivos"
          dropzoneHint="Máx. 10 MB por archivo"
        />
      )}
    </form>
  );
}
