import { RotateCcw } from "lucide-react";
import type { UseFormRegister } from "react-hook-form";
import { TaskEvidenceUpload } from "../../../components/app/TaskEvidenceUpload";
import { TextAreaField } from "../../../components/ui/Field";
import { CreateTicketDivider } from "./createTicketParts";
import type { CreateTicketValues } from "./createTicketModel";

interface CreateTicketMessageFieldsProps {
  register: UseFormRegister<CreateTicketValues>;
  /** Viene de un correo: es el mensaje inicial del ticket. */
  fromEmail: boolean;
  message: string;
  /** Texto del correo tal como llegó; si se editó, se ofrece restaurarlo. */
  originalMessage: string;
  onRestoreMessage: () => void;
  attachments: File[];
  onAttachmentsChange: (files: File[]) => void;
  onReportError: (message: string | null) => void;
}

/** Mensaje inicial o descripción del caso, y los archivos que acompañan el alta. */
export function CreateTicketMessageFields({
  register,
  fromEmail,
  message,
  originalMessage,
  onRestoreMessage,
  attachments,
  onAttachmentsChange,
  onReportError,
}: CreateTicketMessageFieldsProps) {
  return (
    <>
      <CreateTicketDivider
        title={fromEmail ? "Mensaje inicial del ticket" : "Detalles de la incidencia"}
        aside={
          originalMessage && message !== originalMessage ? (
            <button
              type="button"
              onClick={onRestoreMessage}
              className="inline-flex cursor-pointer items-center gap-1 rounded font-medium text-zinc-500 underline-offset-4 transition-colors hover:text-brand-red hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-red"
            >
              <RotateCcw className="size-3" />
              Restaurar texto original
            </button>
          ) : (
            "Opcional"
          )
        }
      />

      <TextAreaField
        id="ticket-initial-message"
        label={fromEmail ? "Mensaje inicial" : "Descripción del caso"}
        rows={2}
        autoGrow
        minHeightPx={42}
        className="text-[12.5px] py-2 leading-relaxed"
        placeholder="Detalles de la incidencia, antecedentes o instrucciones para el equipo…"
        value={message}
        {...register("initialMessage")}
      />

      <TaskEvidenceUpload
        files={attachments}
        onFilesChange={onAttachmentsChange}
        onReportError={onReportError}
        label="Archivos adjuntos (opcional)"
        dropzoneTitle="Haz clic o arrastra archivos al ticket"
        dropzoneHint="Imágenes, PDF u otros documentos · máx. 10 MB por archivo"
      />
    </>
  );
}
