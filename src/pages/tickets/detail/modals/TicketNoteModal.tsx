import { Lock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSubmitHotkey } from "../../../../hooks/useSubmitHotkey";
import { ticketsApi } from "../../../../api/tickets";
import { TaskEvidenceUpload } from "../../../../components/app/TaskEvidenceUpload";
import { FormErrorNotice } from "../../../../components/ui/FormErrorNotice";
import { Badge } from "../../../../components/ui/Badge";
import { Button } from "../../../../components/ui/Button";
import { TextAreaField } from "../../../../components/ui/Field";
import { FormDivider } from "../../../../components/ui/FormDivider";
import { Modal } from "../../../../components/ui/Modal";
import { useReceipts } from "../../../../context/useReceipts";
import { useModalAnimation } from "../../../../hooks/useModalAnimation";
import { useSettle } from "../../../../hooks/useSettle";
import { autoResizeTextarea } from "../../../../lib/autoResizeTextarea";
import { ShortcutHint } from "../../../../components/ui/ShortcutHint";

const MAX_NOTE_LENGTH = 4000;
const NOTE_LENGTH_WARNING = 3800;
const TEXTAREA_MIN_HEIGHT = 52;

interface TicketNoteModalProps {
  open: boolean;
  ticketId: number;
  ticketNumber: string;
  onClose: () => void;
  refreshTicket: () => Promise<void>;
}

/** Escribir una nota es un acto aparte: se pide, se escribe y se cierra. Queda montado para que el borrador sobreviva al cerrar sin guardar. */
export function TicketNoteModal({ open, ticketId, ticketNumber, onClose, refreshTicket }: TicketNoteModalProps) {
  const receipts = useReceipts();
  const [body, setBody] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settle, triggerSettle] = useSettle();
  const { isExiting, requestClose, reset: resetMotion } = useModalAnimation();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!open) return;
    resetMotion();
    setError(null);
  }, [open, resetMotion]);

  useEffect(() => {
    if (open && textareaRef.current) autoResizeTextarea(textareaRef.current, TEXTAREA_MIN_HEIGHT);
  }, [open, body]);

  const save = async () => {
    if (sending) return;
    if (!body.trim()) {
      setError("Nota requerida");
      triggerSettle();
      return;
    }
    try {
      setSending(true);
      setError(null);
      const formData = new FormData();
      formData.append("Direction", "Interna");
      formData.append("BodyText", body.trim());
      attachments.forEach((file) => formData.append("Attachments", file));
      await ticketsApi.createMessage(ticketId, formData);

      setBody("");
      setAttachments([]);
      onClose();
      resetMotion();
      await refreshTicket();
      receipts.done({ action: "nota-ticket", title: "Nota interna guardada", detail: ticketNumber });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar nota");
      triggerSettle();
    } finally {
      setSending(false);
    }
  };

  // Ctrl/⌘ + Enter guarda la nota con el foco en cualquier parte del diálogo.
  useSubmitHotkey(() => void save(), { rootRef: textareaRef });

  if (!open) return null;

  return (
    <Modal
      touchFields
      maxWidth="max-w-xl"
      settle={settle}
      eyebrow={ticketNumber}
      title="Añadir nota interna"
      description={
        <span className="inline-flex flex-wrap items-center gap-2">
          <Badge tone="amber">
            <Lock aria-hidden className="mr-1 h-3 w-3" />
            Privada
          </Badge>
          <span>Solo la ve el personal de Plastifar. El cliente no recibe copia.</span>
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

        <FormDivider title="Nota de seguimiento" />

        <TextAreaField
          label="Mensaje interno"
          required
          autoFocus
          rows={1}
          maxLength={MAX_NOTE_LENGTH}
          value={body}
          placeholder="Lo que el equipo debe saber sobre este caso…"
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
          files={attachments}
          onFilesChange={setAttachments}
          onReportError={setError}
          label="Adjuntos (opcional)"
          dropzoneTitle="Adjuntar archivos"
          dropzoneHint="Máx. 10 MB por archivo"
        />
      </div>
    </Modal>
  );
}
