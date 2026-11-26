import { ArrowDownLeft, ArrowUpRight, ChevronDown, CornerUpLeft, Forward } from "lucide-react";
import { DELIVERY_LABELS, formatEmailListDate } from "../../../lib/format";
import type { EmailThreadMessageResponse } from "../../../types/api";
import { COMPOSER_OPENER_CLASS } from "./detailStyles";
import { cleanSnippet, DELIVERY_TONE, getThreadMessageBadge, threadHistoryView, threadRowPeople, ticketsNote } from "./emailThread";
import type { ComposerMode } from "./replyComposerRules";

const BADGE_ICON = { inbound: ArrowDownLeft, reply: CornerUpLeft, forward: ArrowUpRight };

interface ThreadHistoryProps {
  /** El resto del hilo: el correo abierto ya se ve completo arriba. */
  messages: EmailThreadMessageResponse[];
  openMessageId: number | null;
  expanded: boolean;
  onToggleExpanded: () => void;
  onToggleMessage: (messageId: number) => void;
}

/** Historial compacto del hilo; con muchos mensajes se pliega a los más recientes. */
export function ThreadHistory({ messages, openMessageId, expanded, onToggleExpanded, onToggleMessage }: ThreadHistoryProps) {
  if (messages.length === 0) return null;
  const view = threadHistoryView(messages, expanded);

  return (
    <div className="mb-2">
      <div className="mb-1.5 flex items-center justify-between px-1">
        <span className="text-[11px] font-medium text-zinc-500">Historial del hilo ({messages.length})</span>
        {view.collapsible && (
          <button
            type="button"
            onClick={onToggleExpanded}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-800 transition-colors cursor-pointer"
          >
            <span>{expanded ? "Ver menos" : `Ver anteriores (${view.hiddenCount})`}</span>
            <ChevronDown className={`size-3 transition-transform duration-150 ${expanded ? "rotate-180" : ""}`} aria-hidden />
          </button>
        )}
      </div>

      <div
        className={`space-y-0.5 pr-0.5 ${
          expanded ? "max-h-64 overflow-y-auto" : view.collapsible ? "" : "max-h-40 overflow-y-auto"
        } max-sm:max-h-none max-sm:overflow-visible`}
      >
        {view.visible.map((message) => (
          <ThreadHistoryRow
            key={message.id}
            message={message}
            open={message.id === openMessageId}
            onClick={() => onToggleMessage(message.id)}
          />
        ))}
      </div>
    </div>
  );
}

function ThreadHistoryRow({ message, open, onClick }: { message: EmailThreadMessageResponse; open: boolean; onClick: () => void }) {
  const badge = getThreadMessageBadge(message);
  const BadgeIcon = BADGE_ICON[badge.type];
  const { contactName, authorNote } = threadRowPeople(message);
  const tone = message.deliveryStatus ? DELIVERY_TONE[message.deliveryStatus] : undefined;

  return (
    <button
      type="button"
      onClick={onClick}
      data-open={open}
      className="group flex w-full items-center gap-2 rounded-lg px-2.5 py-1 text-left outline-none transition-all hover:bg-zinc-100/70 focus-visible:ring-2 focus-visible:ring-zinc-400/20 data-[open=true]:bg-zinc-100/90 cursor-pointer max-sm:flex-wrap max-sm:gap-y-0.5 max-sm:py-2"
    >
      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-zinc-500">
        <BadgeIcon className="size-3 text-zinc-400 group-hover:text-zinc-600 transition-colors" />
        <span className="text-zinc-600">{badge.label}</span>
      </span>

      {message.origin === "Tickets" && (
        <span
          title={ticketsNote(message) ?? undefined}
          className="inline-flex shrink-0 items-center rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500"
        >
          Ticket
        </span>
      )}

      <span className="shrink-0 text-zinc-300">·</span>
      <span className="shrink-0 max-w-[130px] sm:max-w-[170px] truncate text-[11.5px] font-medium text-zinc-800 max-sm:min-w-0 max-sm:max-w-none max-sm:shrink max-sm:flex-1 max-sm:text-[12.5px]">{contactName}</span>
      {authorNote && <span className="hidden md:inline shrink-0 text-[10.5px] text-zinc-400">({authorNote})</span>}
      <span className="shrink-0 text-zinc-300 max-sm:hidden">·</span>
      <span className="min-w-0 flex-1 truncate text-[11.5px] text-zinc-500 max-sm:order-last max-sm:basis-full max-sm:whitespace-normal max-sm:line-clamp-2 max-sm:text-[12px]">{cleanSnippet(message.bodyText, message.subject)}</span>

      {message.deliveryStatus && tone && (
        <span className={`shrink-0 text-[10.5px] font-medium ${tone}`}>{DELIVERY_LABELS[message.deliveryStatus]}</span>
      )}

      <span className="shrink-0 text-[11px] tabular-nums font-normal text-zinc-400">{formatEmailListDate(message.createdAt)}</span>
    </button>
  );
}

interface ComposerOpenersProps {
  /** Lo enviado no se responde: solo queda reenviar. */
  outbound: boolean;
  senderLabel: string;
  onOpen: (mode: ComposerMode) => void;
}

/** «Responder» y «Reenviar» a todo el ancho, al pie del correo. */
export function ComposerOpeners({ outbound, senderLabel, onOpen }: ComposerOpenersProps) {
  return (
    <div className={`grid gap-2 ${outbound ? "grid-cols-1" : "grid-cols-2"}`}>
      {!outbound && (
        <button
          type="button"
          data-hotkey="reply"
          onClick={() => onOpen("reply")}
          title={`Responder a ${senderLabel} (R)`}
          className={COMPOSER_OPENER_CLASS}
        >
          <CornerUpLeft className="h-3.5 w-3.5 text-zinc-400 transition-colors group-hover:text-zinc-700" />
          Responder
        </button>
      )}
      <button
        type="button"
        onClick={() => onOpen("forward")}
        title="Reenviar este correo a otra dirección"
        className={COMPOSER_OPENER_CLASS}
      >
        <Forward className="h-3.5 w-3.5 text-zinc-400 transition-colors group-hover:text-zinc-700" />
        Reenviar
      </button>
    </div>
  );
}
