import { Lock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSubmitHotkey } from "../../../../hooks/useSubmitHotkey";
import { tasksApi } from "../../../../api/tasks";
import { TaskEvidenceUpload } from "../../../../components/app/TaskEvidenceUpload";
import { FormErrorNotice } from "../../../../components/ui/FormErrorNotice";
import { Badge } from "../../../../components/ui/Badge";
import { Button } from "../../../../components/ui/Button";
import { TextAreaField } from "../../../../components/ui/Field";
import { Modal } from "../../../../components/ui/Modal";
import { ShortcutHint } from "../../../../components/ui/ShortcutHint";
import { useReceipts } from "../../../../context/useReceipts";
import { useModalAnimation } from "../../../../hooks/useModalAnimation";
import { autoResizeTextarea } from "../../../../lib/autoResizeTextarea";
import type { TaskDetail } from "../../../../types/tasks";
import { TaskFormDivider } from "../../TaskFormDivider";

const MAX_NOTE_LENGTH = 4000;
const NOTE_LENGTH_WARNING = 3800;
const TEXTAREA_MIN_HEIGHT = 52;
/** Tras cada cambio de texto el alto se reajusta con un mínimo menor. */
const TEXTAREA_TYPED_MIN_HEIGHT = 40;

interface TaskNoteModalProps {
  taskId: number;
  taskNumber: string;
  onClose: () => void;
  /** Con adjuntos la API devuelve la tarea ya actualizada. */
  onTaskUpdated: (task: TaskDetail) => void;
  /** Sin adjuntos se relee la tarea para que aparezca la nota. */
  reloadTask: () => Promise<void>;
}

/** Nota interna de seguimiento con adjuntos opcionales; cada apertura empieza en blanco. */
export function TaskNoteModal({ taskId, taskNumber, onClose, onTaskUpdated, reloadTask }: TaskNoteModalProps) {
  const receipts = useReceipts();
  const [body, setBody] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { isExiting, requestClose, reset: resetMotion } = useModalAnimation();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (textareaRef.current) autoResizeTextarea(textareaRef.current, TEXTAREA_TYPED_MIN_HEIGHT);
  }, [body]);

  const save = async () => {
    const trimmed = body.trim();
    if (!trimmed) return;

    try {
      setSending(true);
      setError(null);
      await tasksApi.comment(taskId, trimmed);
      if (files.length > 0) {
        const form = new FormData();
        for (const file of files) form.append("Files", file);
        onTaskUpdated(await tasksApi.addAttachments(taskId, form));
      } else {
        await reloadTask();
      }
      setBody("");
      setFiles([]);
      receipts.done({ action: "nota-tarea", title: "Nota interna guardada", detail: taskNumber });
      requestClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar la nota");
    } finally {
      setSending(false);
    }
  };

  // Ctrl/⌘ + Enter guarda la nota con el foco en cualquier parte del diálogo.
  useSubmitHotkey(() => void save(), { rootRef: textareaRef });

  return (
    <Modal
      touchFields
      maxWidth="max-w-xl"
      eyebrow={taskNumber}
      title="Añadir nota interna"
      description={
        <span className="inline-flex flex-wrap items-center gap-2">
          <Badge tone="amber">
            <Lock aria-hidden className="mr-1 h-3 w-3" />
            Privada
          </Badge>
          <span>Solo la ve el personal del equipo. El cliente no recibe copia.</span>
        </span>
      }
      onClose={() => {
        if (!sending) {
          onClose();
          resetMotion();
        }
      }}
      isExiting={isExiting}
      onRequestClose={requestClose}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <ShortcutHint action="para guardar" />
          <div className="flex items-center gap-2 ml-auto">
            <Button type="button" variant="secondary" size="sm" disabled={sending} onClick={requestClose}>
              Cancelar
            </Button>
            <Button type="button" size="sm" isLoading={sending} disabled={!body.trim()} onClick={() => void save()}>
              Guardar nota
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3 text-left">
        {error && <FormErrorNotice message={error} />}

        <TaskFormDivider title="Nota de seguimiento" />

        <TextAreaField
          label="Mensaje interno"
          required
          autoFocus
          rows={1}
          maxLength={MAX_NOTE_LENGTH}
          value={body}
          placeholder="Escribe lo que el equipo deba saber: cómo fue la llamada, qué se intentó ya, con quién quedó pendiente…"
          onChange={(e) => {
            setBody(e.target.value);
            if (error) setError(null);
            autoResizeTextarea(e.target, TEXTAREA_MIN_HEIGHT);
          }}
          className="min-h-0 resize-none overflow-hidden text-[12.5px] py-2 leading-relaxed [field-sizing:content]"
          hint={
            body.length > 0 ? (
              <span
                className={`block text-right text-[11px] tabular-nums text-zinc-400 ${
                  body.length > NOTE_LENGTH_WARNING ? "text-brand-red font-medium" : ""
                }`}
              >
                {body.length} / {MAX_NOTE_LENGTH}
              </span>
            ) : undefined
          }
          ref={(el) => {
            textareaRef.current = el;
            if (el) autoResizeTextarea(el, TEXTAREA_MIN_HEIGHT);
          }}
        />

        <TaskEvidenceUpload
          files={files}
          onFilesChange={setFiles}
          onReportError={setError}
          label="Adjuntos (opcional)"
          dropzoneTitle="Adjuntar archivos"
          dropzoneHint="Máx. 10 MB por archivo"
        />
      </div>
    </Modal>
  );
}
