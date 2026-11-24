import { AlertTriangle, ChevronsUpDown, Eye, FileText, Lock, Mail, Paperclip } from "lucide-react";
import { Fragment, useState } from "react";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { EmailBodyFrame } from "../../components/ui/EmailBodyFrame";
import { splitTextQuote } from "../../lib/emailQuotes";
import { DELIVERY_LABELS, formatBytes, formatDateTime } from "../../lib/format";
import type { TicketAttachmentResponse, TicketMessageResponse } from "../../types/api";
import { FormattedTicketBody } from "./FormattedTicketBody";
import { originLabel } from "./ticketOrigin";

type BadgeTone = "neutral" | "red" | "green" | "amber" | "slate" | "completed" | "white" | "red-solid";

/** Tono de la insignia segun como terminó el correo de una respuesta. Solo lo ve el personal. */
const deliveryTones: Record<string, BadgeTone> = {
  Queued: "amber",
  Sent: "neutral",
  Delivered: "green",
  Delayed: "amber",
  Bounced: "red",
  Complained: "red",
  Failed: "red",
};

/** Lo que una etiqueta pequeña no basta para contar: advertencias críticas de entrega. */
const deliveryWarnings: Record<string, string> = {
  Queued: "El proveedor no respondió: la respuesta espera en la cola de salida y se reintenta sola.",
  Bounced: "El correo del cliente rechazó la respuesta. Verifica la dirección de contacto.",
  Complained: "El cliente marcó esta respuesta como spam.",
  Failed: "Se agotaron los reintentos: esta respuesta nunca llegó al cliente.",
};

interface AttachmentChipProps {
  attachment: TicketAttachmentResponse;
  onOpen: () => void;
}

/** Chip de adjunto con la anatomía del chip de ticket: sello, nombre y peso; el sello se enciende al pasar. */
export function AttachmentChip({ attachment, onOpen }: AttachmentChipProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      title={`Abrir ${attachment.fileName}`}
      className="group/file inline-flex h-7 max-w-full cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 bg-white pl-1 pr-2.5 text-[11.5px] font-medium text-zinc-700 shadow-2xs outline-none transition-[background-color,border-color,color,transform] duration-200 ease-out hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-brand-red/25 motion-reduce:transition-none motion-reduce:active:scale-100"
    >
      <span
        aria-hidden
        className="flex size-5 shrink-0 items-center justify-center rounded-md bg-zinc-100 text-zinc-500 transition-colors duration-200 group-hover/file:bg-brand-red/10 group-hover/file:text-brand-red"
      >
        <FileText className="size-3" strokeWidth={2.25} />
      </span>
      <span className="max-w-[220px] truncate">{attachment.fileName}</span>
      <span className="shrink-0 font-heading text-[10px] font-bold tabular-nums text-zinc-400">
        {formatBytes(attachment.sizeBytes)}
      </span>
      <Eye
        aria-hidden
        className="size-3 shrink-0 text-zinc-400 opacity-0 transition-opacity duration-200 group-hover/file:opacity-100 group-focus-visible/file:opacity-100"
      />
    </button>
  );
}

interface TicketMessageCardProps {
  message: TicketMessageResponse;
  channel: string;
  requesterName: string | null | undefined;
  isLatest: boolean;
  onOpenAttachment: (attachments: TicketAttachmentResponse[], attachmentId: number) => void;
}

/** Tarjeta para intervenciones del hilo de conversación y notas internas. */
export function TicketMessageCard({
  message,
  channel,
  requesterName,
  isLatest,
  onOpenAttachment,
}: TicketMessageCardProps) {
  const direction = message.direction.toLowerCase();
  const isInternal = direction === "interna";
  const isOutbound = direction === "saliente";
  const deliveryKey = isOutbound ? message.deliveryStatus ?? undefined : undefined;
  const deliveryTone = deliveryKey ? deliveryTones[deliveryKey] : undefined;
  const deliveryWarning = deliveryKey ? deliveryWarnings[deliveryKey] : undefined;
  const origin = originLabel(channel);
  const isEmailChannel = channel.toLowerCase() === "correo";

  const author = message.authorStaffName ?? message.authorContactName ?? requesterName ?? "Remitente";
  // El HTML ajeno del cliente va a marco aislado solo si tiene etiquetas complejas; si no, usa FormattedTicketBody.
  const rawHtml = !isInternal && !isOutbound ? message.bodyHtml?.trim() : undefined;
  const isComplexHtml = Boolean(
    rawHtml && /<(table|img|iframe|style|font|span\s+style|div\s+style|h[1-6]|ul|ol|blockquote)\b/i.test(rawHtml)
  );
  const clientHtml = isComplexHtml ? rawHtml : undefined;
  const seed = message.authorStaffId ?? message.authorContactId ?? 1;

  // Papel blanco con filete para todo lo que ve el cliente; ámbar solo para lo interno.
  const containerClass = isInternal ? "border-amber-200/90 bg-amber-50/30" : "border-zinc-200 bg-white";
  const headerClass = isInternal ? "border-b border-amber-200/70" : "border-b border-zinc-100";

  return (
    <article className={`overflow-hidden rounded-lg border shadow-2xs ${containerClass}`}>
      {/* Cabecera del mensaje */}
      <header className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3.5 py-2 ${headerClass}`}>
        <div className="flex min-w-0 items-center gap-2">
          <Avatar name={author} seed={seed} size={24} />
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="truncate text-[12.5px] font-semibold text-zinc-900 leading-tight" title={author}>
              {author}
            </span>

            {/* Papel del mensaje, en versalitas: la voz de los pies del chip. */}
            {isInternal ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-200/70 px-1.5 py-0.5 font-heading text-[9.5px] font-bold uppercase leading-none tracking-[0.06em] text-amber-900">
                <Lock aria-hidden className="size-2.5" />
                Nota interna
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-1.5 py-0.5 font-heading text-[9.5px] font-bold uppercase leading-none tracking-[0.06em] text-zinc-600">
                {message.isOrigin && isEmailChannel && <Mail aria-hidden className="size-2.5 text-zinc-500" />}
                {message.isOrigin ? origin.label : isOutbound ? "Respuesta" : "Cliente"}
              </span>
            )}

            <span aria-hidden className="text-zinc-300">·</span>
            <time dateTime={message.createdAt} className="text-[11px] tabular-nums text-zinc-400">
              {formatDateTime(message.createdAt)}
            </time>
          </div>
        </div>

        {/* Insignias de la derecha (origen, entrega, más reciente) */}
        <div className="flex flex-wrap items-center gap-1.5">
          {message.isOrigin && (
            <Badge tone="neutral" title={`${origin.hint} ${formatDateTime(message.createdAt)}`}>
              {origin.label}
            </Badge>
          )}
          {deliveryKey && deliveryTone && (
            <Badge tone={deliveryTone} title={message.deliveryDetail ?? undefined}>
              {DELIVERY_LABELS[deliveryKey]}
            </Badge>
          )}
          {isLatest && (
            <Badge
              tone="red"
              className="uppercase tracking-[0.06em] animate-pulse motion-reduce:animate-none"
            >
              Más reciente
            </Badge>
          )}
        </div>
      </header>

      {/* Alerta si falló la entrega */}
      {deliveryWarning && (
        <div className="mx-3.5 mt-2.5 flex items-center gap-2.5 rounded-lg border border-brand-red/25 bg-brand-red/[0.04] py-1.5 pl-1.5 pr-2.5 text-[11.5px] font-medium text-brand-red-dark">
          <span
            aria-hidden
            className="flex size-5 shrink-0 items-center justify-center rounded-md bg-brand-red/10 text-brand-red"
          >
            <AlertTriangle className="size-3" strokeWidth={2.5} />
          </span>
          <span>
            {deliveryWarning}
            {message.deliveryDetail && <span className="font-normal text-brand-red"> ({message.deliveryDetail})</span>}
          </span>
        </div>
      )}

      {/* Cuerpo del mensaje */}
      <div className="px-3.5 py-3">
        <div className="text-[13px] leading-relaxed text-zinc-800">
          {clientHtml ? (
            <EmailBodyFrame html={clientHtml} title={`Mensaje de ${author}`} fit />
          ) : (
            <FormattedTicketBody text={message.bodyText} html={message.bodyHtml} />
          )}
        </div>

        {/* Adjuntos en el mensaje */}
        {message.attachments.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-zinc-100 pt-2.5">
            {message.attachments.map((attachment) => (
              <AttachmentChip
                key={attachment.id}
                attachment={attachment}
                onOpen={() => onOpenAttachment(message.attachments, attachment.id)}
              />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

/** Primeras palabras del mensaje nuevo, sin el historial que arrastra. */
function messageSnippet(message: TicketMessageResponse): string {
  const raw =
    message.bodyText?.trim() ||
    (message.bodyHtml
      ? new DOMParser().parseFromString(message.bodyHtml.replace(/<br\s*\/?>/gi, "\n"), "text/html").body.textContent ?? ""
      : "");
  const own = splitTextQuote(raw).body.replace(/\s+/g, " ").trim();
  return own.length > 160 ? `${own.slice(0, 159)}…` : own;
}

/** Fila plegada: quién, cuándo y de qué iba, sin montar el cuerpo ni su marco. */
function CollapsedMessageRow({
  message,
  channel,
  requesterName,
  onExpand,
}: {
  message: TicketMessageResponse;
  channel: string;
  requesterName: string | null | undefined;
  onExpand: () => void;
}) {
  const author = message.authorStaffName ?? message.authorContactName ?? requesterName ?? "Remitente";
  const isOutbound = message.direction.toLowerCase() === "saliente";
  const seed = message.authorStaffId ?? message.authorContactId ?? 1;
  const origin = originLabel(channel);

  return (
    <button
      type="button"
      onClick={onExpand}
      className="flex w-full items-center gap-2.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-left shadow-2xs transition-colors hover:bg-zinc-50"
    >
      <Avatar name={author} seed={seed} size={20} />
      <span className="min-w-0 truncate text-[12.5px] font-semibold text-zinc-900 sm:shrink-0">{author}</span>
      <span className="shrink-0 rounded-md bg-zinc-100 px-1.5 py-0.5 font-heading text-[9px] font-bold uppercase tracking-[0.06em] text-zinc-500">
        {message.isOrigin ? origin.label : isOutbound ? "Respuesta" : "Cliente"}
      </span>
      <span className="min-w-0 flex-1 truncate text-[12px] text-zinc-500">{messageSnippet(message)}</span>
      {message.attachments.length > 0 && <Paperclip aria-label="Con adjuntos" className="size-3.5 shrink-0 text-zinc-400" />}
      <time dateTime={message.createdAt} className="shrink-0 text-[11px] tabular-nums text-zinc-400 max-sm:hidden">
        {formatDateTime(message.createdAt)}
      </time>
    </button>
  );
}

/** A partir de este largo el hilo pliega los mensajes intermedios. */
const COLLAPSE_FROM = 6;
/** Los más recientes siempre se ven completos. */
const KEEP_LATEST = 2;

/**
 * Hilo de conversación del ticket. En hilos largos deja completos el primero y los dos últimos;
 * los del medio quedan como filas que se abren una a una o todas a la vez.
 */
export function TicketThread({
  messages,
  channel,
  requesterName,
  onOpenAttachment,
}: {
  messages: TicketMessageResponse[];
  channel: string;
  requesterName: string | null | undefined;
  onOpenAttachment: (attachments: TicketAttachmentResponse[], attachmentId: number) => void;
}) {
  const [expandAll, setExpandAll] = useState(false);
  const [opened, setOpened] = useState<ReadonlySet<number>>(() => new Set());

  const collapsible = !expandAll && messages.length >= COLLAPSE_FROM;
  const isFolded = (message: TicketMessageResponse, index: number) =>
    collapsible && index > 0 && index < messages.length - KEEP_LATEST && !opened.has(message.id);
  const foldedCount = messages.filter(isFolded).length;

  return (
    <>
      {messages.map((message, index) => (
        <Fragment key={message.id}>
          {index === 1 && foldedCount > 0 && (
            <button
              type="button"
              onClick={() => setExpandAll(true)}
              className="mx-auto flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[11.5px] font-medium text-zinc-600 transition-colors hover:bg-white hover:text-zinc-900"
            >
              <ChevronsUpDown className="size-3.5" />
              {foldedCount === 1 ? "Expandir 1 mensaje plegado" : `Expandir los ${foldedCount} mensajes plegados`}
            </button>
          )}
          {isFolded(message, index) ? (
            <CollapsedMessageRow
              message={message}
              channel={channel}
              requesterName={requesterName}
              onExpand={() => setOpened((current) => new Set(current).add(message.id))}
            />
          ) : (
            <TicketMessageCard
              message={message}
              channel={channel}
              requesterName={requesterName}
              isLatest={messages.length > 1 && index === messages.length - 1}
              onOpenAttachment={onOpenAttachment}
            />
          )}
        </Fragment>
      ))}
    </>
  );
}
