import { Paperclip, RotateCcw, X } from "lucide-react";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { Alert } from "../../../components/ui/Alert";
import { Button as PfButton } from "../../../components/ui/Button";
import { EmailBodyFrame } from "../../../components/ui/EmailBodyFrame";
import { DELIVERY_LABELS, formatBytes, formatDateTime } from "../../../lib/format";
import type { EmailAttachmentResponse, EmailThreadMessageResponse } from "../../../types/api";
import { ATTACHMENT_CHIP_CLASS, SPOOFING_WARNING, UNVERIFIED_SENDER_WARNING } from "./detailStyles";
import { ALERTING_STATUSES, getThreadMessageBadge, openMessageContent, ticketsNote, type FetchedBody } from "./emailThread";
import { TicketsOriginPopover } from "./TicketsOriginPopover";
import { ScrollFadeArea } from "../../../components/ui/ScrollFadeArea";

interface ThreadMessageViewProps {
  message: EmailThreadMessageResponse;
  fetchedBody: FetchedBody;
  ticketId: number | null;
  ticketNumber?: string | null;
  canRetrySend: boolean;
  retrying: boolean;
  onRetrySend: (messageId: number) => void;
  onRetryBody: (messageId: number) => void;
  onOpenAttachment: (attachments: EmailAttachmentResponse[], index: number) => void;
  onClose: () => void;
}

/** Mensaje del hilo abierto encima del correo, con su estado de entrega, cuerpo completo y adjuntos. */
export function ThreadMessageView({
  message,
  fetchedBody,
  ticketId,
  ticketNumber,
  canRetrySend,
  retrying,
  onRetrySend,
  onRetryBody,
  onOpenAttachment,
  onClose,
}: ThreadMessageViewProps) {
  const phone = useIsMobile(639);
  const badge = getThreadMessageBadge(message);
  const body = openMessageContent(message, fetchedBody);
  const originNote = ticketsNote(message);
  const status = message.deliveryStatus;

  return (
    <div className="absolute inset-0 z-10 flex flex-col bg-white animate-plf-apple-tab">
      <div className="flex shrink-0 items-start gap-2.5 border-b border-line px-4 py-2.5">
        <span
          className={`mt-0.5 inline-flex shrink-0 items-center rounded-full px-2 py-0.5 font-heading text-[9px] font-bold uppercase tracking-[0.05em] ${badge.className}`}
        >
          {badge.label}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-[13.5px] font-bold tracking-[-0.01em] text-ink max-sm:whitespace-normal max-sm:break-words">{message.subject}</p>
          <p className="mt-0.5 truncate text-[11px] text-subtle max-sm:whitespace-normal max-sm:break-words">
            <span className="font-semibold text-brand-gray">
              {message.direction === "Outbound" ? message.authorName : "Del cliente"}
            </span>
            {" · "}
            {message.fromName ?? message.fromEmail}
            {" · Para: "}
            {message.toEmails.join(", ")}
            {(message.bccEmails ?? []).length > 0 && ` · CCO: ${message.bccEmails.join(", ")}`}
            <span className="sm:hidden"> · {formatDateTime(message.createdAt)}</span>
          </p>
        </div>
        {originNote && <TicketsOriginPopover note={originNote} ticketId={ticketId} ticketNumber={ticketNumber} />}
        <span className="shrink-0 whitespace-nowrap text-[11px] font-medium text-faint max-sm:hidden">{formatDateTime(message.createdAt)}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Volver al correo"
          title="Volver al correo"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-edge text-brand-gray outline-none transition-colors hover:bg-fill hover:text-ink focus-visible:ring-3 focus-visible:ring-brand-red/20 max-sm:-mr-2 max-sm:-mt-1.5 max-sm:size-10 max-sm:rounded-full"
        >
          <X className="h-3.5 w-3.5 max-sm:size-5" />
        </button>
      </div>

      {status && ALERTING_STATUSES.has(status) && (
        <div className="shrink-0 border-b border-line px-4 py-2">
          <Alert variant={status === "Queued" ? "info" : "error"}>
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>
                {DELIVERY_LABELS[status]}.{" "}
                {status === "Queued"
                  ? `Se reintentará solo. ${message.deliveryDetail ?? ""}`
                  : (message.deliveryDetail ?? "El proveedor no dio más detalle.")}
              </span>
              {status === "Failed" && canRetrySend && (
                <PfButton size="sm" variant="ghost" className="h-6 px-2" isLoading={retrying} onClick={() => onRetrySend(message.id)}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reintentar
                </PfButton>
              )}
            </span>
          </Alert>
        </div>
      )}

      {message.direction === "Inbound" && message.authFailed && (
        <div className="shrink-0 border-b border-line px-4 py-2" title={message.authResult ?? undefined}>
          <Alert variant={message.authUnverified ? "warning" : "error"}>
            {message.authUnverified ? UNVERIFIED_SENDER_WARNING : SPOOFING_WARNING}
          </Alert>
        </div>
      )}

      {body.loading ? (
        <div className="min-h-0 flex-1 space-y-2 px-4 py-3" aria-busy="true">
          <div className="h-3 w-3/4 animate-pulse rounded bg-fill" />
          <div className="h-3 w-full animate-pulse rounded bg-fill" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-fill" />
        </div>
      ) : body.failed ? (
        <ScrollFadeArea className="flex-1" contentClassName="px-4 py-3">
          <div className="mb-2 flex items-center gap-2 text-[12px] text-brand-gray">
            <span>No se pudo cargar el correo completo; abajo va un extracto.</span>
            <button type="button" onClick={() => onRetryBody(message.id)} className="font-medium text-brand-red hover:underline">
              Reintentar
            </button>
          </div>
          <div className="whitespace-pre-wrap text-[13px] leading-relaxed text-ink">{message.bodyText}</div>
        </ScrollFadeArea>
      ) : body.html ? (
        phone ? (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <EmailBodyFrame key={message.id} html={body.html} title={`Correo de ${message.fromEmail}`} fit fitWidth />
          </div>
        ) : (
          <EmailBodyFrame key={message.id} html={body.html} title={`Correo de ${message.fromEmail}`} className="min-h-0 flex-1" />
        )
      ) : (
        <ScrollFadeArea className="flex-1" contentClassName="whitespace-pre-wrap px-4 py-3 text-[13px] leading-relaxed text-ink">
          {body.text}
        </ScrollFadeArea>
      )}

      {body.attachments.length > 0 && (
        <div className="flex shrink-0 flex-wrap gap-1.5 border-t border-line px-4 py-2">
          {body.attachments.map((attachment, position) => (
            <button
              key={attachment.id}
              type="button"
              disabled={!attachment.available}
              onClick={() => onOpenAttachment(body.attachments, position)}
              className={`${ATTACHMENT_CHIP_CLASS} focus-visible:ring-3 focus-visible:ring-brand-red/12`}
            >
              <Paperclip className="h-3 w-3 text-faint transition-colors group-hover:text-brand-red" />
              {attachment.fileName}
              <span className="text-subtle">· {formatBytes(attachment.sizeBytes)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
