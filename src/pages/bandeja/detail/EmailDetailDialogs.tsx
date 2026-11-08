import { ShieldAlert, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog";
import type { EmailAttachmentResponse, EmailDetailResponse } from "../../../types/api";
import { CreateTicketModal } from "../../tickets/CreateTicketModal";
import { TaskFormModal } from "../../tasks/TaskFormModal";

interface DeleteForeverDialogProps {
  displayName: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export function DeleteForeverDialog({ displayName, onConfirm, onClose }: DeleteForeverDialogProps) {
  return (
    <ConfirmDialog
      tone="danger"
      eyebrow="Papelera"
      icon={Trash2}
      title="Eliminar definitivamente"
      description={
        <>
          Se borrará la conversación con {displayName} y sus adjuntos. Si pertenece a un ticket no se elimina: es el historial del
          caso. Esto no se puede deshacer.
        </>
      }
      confirmLabel="Eliminar"
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}

interface DangerousAttachmentDialogProps {
  attachment: EmailAttachmentResponse;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

/** Un ejecutable no se abre en el visor: se avisa antes de descargarlo. */
export function DangerousAttachmentDialog({ attachment, onConfirm, onClose }: DangerousAttachmentDialogProps) {
  return (
    <ConfirmDialog
      eyebrow="Adjuntos"
      icon={ShieldAlert}
      title="Archivo potencialmente peligroso"
      description={
        <>
          <strong className="font-semibold text-ink">{attachment.fileName}</strong> es un ejecutable, un guion o una imagen de disco. No
          se abre en el visor: solo se descarga, y conviene no ejecutarlo si no esperabas recibirlo.
          {attachment.scanStatus === "Skipped" && " El antivirus no lo revisó."}
        </>
      }
      confirmLabel="Descargar igual"
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}

interface CreateFromEmailProps {
  email: EmailDetailResponse;
  onClose: () => void;
}

/** Ticket nuevo prellenado con el correo; el remitente es el cliente salvo en lo enviado, donde es el destinatario. */
export function CreateTicketFromEmail({
  email,
  onClose,
  onCreated,
}: CreateFromEmailProps & { onCreated: Parameters<typeof CreateTicketModal>[0]["onCreated"] }) {
  const isOutbound = email.direction === "Outbound";
  return (
    <CreateTicketModal
      emailId={email.id}
      initialSubject={email.subject}
      initialMessage={email.bodyText || ""}
      senderEmail={isOutbound ? (email.toEmails[0] ?? email.fromEmail) : email.fromEmail}
      senderName={isOutbound ? undefined : (email.fromName ?? undefined)}
      emailDirection={isOutbound ? "outbound" : "inbound"}
      initialAssignedStaffId={email.assignedStaffId}
      onClose={onClose}
      onCreated={onCreated}
    />
  );
}

/** Tarea nueva prellenada con el asunto, el cuerpo y los adjuntos del correo. */
export function CreateTaskFromEmail({
  email,
  onClose,
  onSaved,
}: CreateFromEmailProps & { onSaved: Parameters<typeof TaskFormModal>[0]["onSaved"] }) {
  return (
    <TaskFormModal
      prefill={{
        emailId: email.id,
        title: email.subject || "",
        instructions: email.bodyText || "",
        senderEmail: email.fromEmail,
        attachments: email.attachments.map((file) => ({
          id: file.id,
          fileName: file.fileName,
          sizeBytes: file.sizeBytes,
          available: file.available,
          dangerous: file.dangerous,
        })),
      }}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}
