import { Paperclip, ShieldAlert } from "lucide-react";
import { Separator } from "../../../components/shadcn/separator";
import { Alert } from "../../../components/ui/Alert";
import { EmailBodyFrame } from "../../../components/ui/EmailBodyFrame";
import { formatBytes } from "../../../lib/format";
import type { EmailAttachmentResponse, EmailDetailResponse } from "../../../types/api";
import { ATTACHMENT_CHIP_CLASS, SPOOFING_WARNING, UNVERIFIED_SENDER_WARNING } from "./detailStyles";

interface EmailBodyProps {
  email: EmailDetailResponse;
  /** Con el menú de exportar abierto el iframe no captura clics, para que cerrarlo funcione al pulsar encima. */
  frameInert: boolean;
  /** Teléfono: el cuerpo mide lo que su contenido (escalado al ancho) y desplaza la columna entera, en vez de tener scroll propio. */
  fit?: boolean;
}

/** Aviso de suplantación y cuerpo del correo: HTML aislado en iframe, texto plano o aviso de vacío. */
export function EmailBody({ email, frameInert, fit = false }: EmailBodyProps) {
  return (
    <>
      {email.direction === "Inbound" && email.authFailed && (
        <div className="shrink-0 px-4 pb-2 pt-2" title={email.authResult ?? undefined}>
          <Alert variant={email.authUnverified ? "warning" : "error"}>
            {email.authUnverified ? UNVERIFIED_SENDER_WARNING : SPOOFING_WARNING}
          </Alert>
        </div>
      )}

      {email.bodyHtml ? (
        <EmailBodyFrame
          key={email.id}
          html={email.bodyHtml}
          title="Cuerpo del correo"
          fit={fit}
          fitWidth={fit}
          className={`${fit ? "" : "min-h-0 flex-1"} ${frameInert ? "pointer-events-none" : ""}`}
        />
      ) : email.bodyText ? (
        <pre
          className={`whitespace-pre-wrap break-words p-4 font-sans text-[13px] leading-relaxed text-ink ${
            fit ? "max-sm:text-[14px]" : "min-h-0 flex-1 overflow-y-auto"
          }`}
        >
          {email.bodyText}
        </pre>
      ) : (
        <p className={`p-4 text-[13px] text-subtle ${fit ? "" : "min-h-0 flex-1"}`}>Este correo no tiene contenido.</p>
      )}
    </>
  );
}

function attachmentTitle(attachment: EmailAttachmentResponse): string {
  if (attachment.scanStatus === "Infected") return `El antivirus detectó una amenaza (${attachment.scanDetail ?? "sin detalle"})`;
  if (!attachment.available) return "El archivo se eliminó por antigüedad";
  if (attachment.dangerous) return "Archivo de tipo peligroso: solo se descarga";
  return `Ver ${attachment.fileName}`;
}

interface EmailAttachmentListProps {
  attachments: EmailAttachmentResponse[];
  onOpen: (index: number) => void;
}

/** Adjuntos del correo: los peligrosos o infectados se marcan y los vencidos quedan tachados. */
export function EmailAttachmentList({ attachments, onOpen }: EmailAttachmentListProps) {
  if (attachments.length === 0) return null;
  return (
    <>
      <Separator className="bg-line" />
      <div className="shrink-0 px-4 py-2.5">
        <p className="mb-1.5 font-heading text-[10px] font-semibold uppercase tracking-[0.08em] text-faint">
          Adjuntos ({attachments.length})
        </p>
        <div className="flex flex-wrap gap-2">
          {attachments.map((attachment, position) => (
            <button
              key={attachment.id}
              type="button"
              disabled={!attachment.available}
              onClick={() => onOpen(position)}
              title={attachmentTitle(attachment)}
              className={`${ATTACHMENT_CHIP_CLASS} focus-visible:border-brand-red/40 focus-visible:ring-3 focus-visible:ring-brand-red/12 disabled:cursor-not-allowed disabled:line-through disabled:opacity-50 disabled:hover:border-line disabled:hover:bg-canvas disabled:hover:text-brand-gray`}
            >
              {attachment.dangerous || attachment.scanStatus === "Infected" ? (
                <ShieldAlert className="h-3.5 w-3.5 text-brand-red" />
              ) : (
                <Paperclip className="h-3.5 w-3.5 text-faint transition-colors group-hover:text-brand-red" />
              )}
              {attachment.fileName}
              <span className="text-subtle">· {formatBytes(attachment.sizeBytes)}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
