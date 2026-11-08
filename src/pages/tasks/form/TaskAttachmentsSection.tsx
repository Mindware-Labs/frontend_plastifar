import { TaskEvidenceUpload } from "../../../components/app/TaskEvidenceUpload";
import type { EmailTaskPrefill } from "../../../types/tasks";
import { TaskFormSectionDivider } from "./taskFormParts";

interface TaskAttachmentsSectionProps {
  prefill?: EmailTaskPrefill;
  isEdit: boolean;
  inheritedIds: number[];
  onToggleInherited: (attachmentId: number) => void;
  files: File[];
  onFilesChange: (files: File[]) => void;
  onReportError: (message: string | null) => void;
}

/** Adjuntos del correo de origen que se heredan y, al crear, archivos nuevos. */
export function TaskAttachmentsSection({
  prefill,
  isEdit,
  inheritedIds,
  onToggleInherited,
  files,
  onFilesChange,
  onReportError,
}: TaskAttachmentsSectionProps) {
  const hasEmailAttachments = Boolean(prefill && prefill.attachments.length > 0);
  if (!hasEmailAttachments && isEdit) return null;

  return (
    <>
      <TaskFormSectionDivider title="Documentos y adjuntos" />

      {prefill && hasEmailAttachments && (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="font-heading text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            Adjuntos del correo original
          </legend>
          <ul className="flex flex-col gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50/50 p-2.5">
            {prefill.attachments.map((file) => {
              const blocked = !file.available || file.dangerous;
              return (
                <li key={file.id}>
                  <label className="flex items-center gap-2 text-[12px] text-zinc-700 cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded border-zinc-300 text-brand-red focus:ring-brand-red/20 accent-brand-red"
                      checked={!blocked && inheritedIds.includes(file.id)}
                      disabled={blocked}
                      onChange={() => onToggleInherited(file.id)}
                    />
                    <span className={blocked ? "text-zinc-400 line-through" : "font-medium"}>
                      {file.fileName}
                      {blocked ? " · no disponible" : ""}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}

      {!isEdit && (
        <TaskEvidenceUpload
          files={files}
          onFilesChange={onFilesChange}
          onReportError={onReportError}
          label="Archivos adjuntos iniciales"
          dropzoneTitle="Haz clic para adjuntar archivos"
          dropzoneHint="Documentos, imágenes o guías para quien reciba la tarea."
        />
      )}
    </>
  );
}
