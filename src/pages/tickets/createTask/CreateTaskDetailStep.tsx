import { TaskEvidenceUpload } from "../../../components/app/TaskEvidenceUpload";
import { TextAreaField, TextField } from "../../../components/ui/Field";
import type { CreateTaskForm } from "./useCreateTaskForm";

/** Primer paso: título, instrucciones y documentos de referencia. */
export function CreateTaskDetailStep({ form }: { form: CreateTaskForm }) {
  return (
    <>
      <TextField
        id="task-title"
        label="Título de la tarea *"
        placeholder="Ej.: Investigar lote reportado con almacén"
        value={form.title}
        onChange={(e) => form.setTitle(e.target.value)}
        state={form.error && !form.title.trim() ? "error" : "idle"}
        size="sm"
        autoFocus
      />

      <TextAreaField
        id="task-description"
        label="Descripción o instrucciones"
        placeholder="Detalla qué se necesita averiguar, qué pruebas realizar o qué información recopilar..."
        value={form.description}
        onChange={(e) => form.setDescription(e.target.value)}
        autoGrow
        className="text-[12.5px] shadow-2xs"
      />

      <TaskEvidenceUpload
        files={form.evidenceFiles}
        onFilesChange={form.setEvidenceFiles}
        label="Documentos adjuntos (opcional)"
        dropzoneTitle="Haz clic o arrastra documentos de referencia"
        dropzoneHint="Instrucciones, fotos del lote, correos o cualquier archivo útil para quien ejecute la tarea."
        onReportError={form.reportEvidenceError}
      />
    </>
  );
}
