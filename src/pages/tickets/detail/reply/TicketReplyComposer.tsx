import { Paperclip, Send, X } from "lucide-react";
import type { RefObject } from "react";
import { TicketPendingFileList } from "../../../../components/app/TicketPendingFileList";
import { AnimatedCheckIcon } from "../../../../components/ui/AnimatedCheckIcon";
import { Button } from "../../../../components/ui/Button";
import { dialogHeaderStackClass } from "../../../../components/ui/dialogHeaderStyles";
import { LazyBlockEditor } from "../../../../components/ui/LazyBlockEditor";
import { useIsMobile } from "../../../../hooks/useIsMobile";
import { useVisibleViewport } from "../../../../hooks/useVisibleViewport";
import { useSubmitHotkey } from "../../../../hooks/useSubmitHotkey";
import { createPortal } from "../../../../lib/portal";
import type { TicketDetailResponse } from "../../../../types/api";
import { CannedPicker } from "../../../bandeja/CannedPicker";
import { ComposerSendSuccessLayer } from "../../../bandeja/ComposerSendSuccessLayer";
import { TICKET_REPLY_SEND_CELEBRATION_MS } from "../../../bandeja/useComposerSendCelebration";
import type { TicketReplyController } from "./useTicketReply";

/** El atajo se nombra con la tecla que la persona tiene delante, no con las dos. */
const SEND_SHORTCUT =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘ + Enter" : "Ctrl + Enter";

const attachLabelClass =
  "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-white px-2.5 max-sm:size-8 max-sm:justify-center max-sm:px-0 " +
  "text-[11.5px] font-medium text-zinc-600 shadow-2xs transition-all duration-300 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 active:scale-95";

const attachSuccessLabelClass =
  "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 max-sm:h-8 max-sm:px-2 " +
  "text-[11.5px] font-semibold text-emerald-700 shadow-2xs ring-2 ring-emerald-200/70 transition-all duration-300 active:scale-95";

const attachExitingLabelClass =
  "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/40 px-2.5 max-sm:h-8 max-sm:px-2 " +
  "text-[11.5px] font-medium text-emerald-600 shadow-2xs ring-1 ring-emerald-100/50 transition-all duration-300 active:scale-95";

interface TicketReplyComposerProps {
  ticket: Pick<TicketDetailResponse, "number" | "subject">;
  reply: Omit<TicketReplyController, "panelRef">;
  /** Va aparte del controlador: el panel animado necesita el elemento real. */
  panelRef: RefObject<HTMLDivElement | null>;
}

/** Panel que ocupa la zona de conversación mientras se redacta la respuesta al cliente. */
export function TicketReplyComposer({ ticket, reply, panelRef }: TicketReplyComposerProps) {
  const { composerExiting, successPayload } = reply;
  // Teléfono: el editor es una capa a pantalla completa que ocupa solo lo visible, así el teclado no la encoge ni la tapa.
  const phone = useIsMobile(639);
  const viewport = useVisibleViewport();

  // Solo con el foco dentro del compositor: un Ctrl/⌘ + Enter suelto en la ficha no envía.
  useSubmitHotkey(() => reply.send(), { scope: "focus", rootRef: panelRef });

  const composer = (
    <div
      ref={panelRef}
      aria-hidden={composerExiting}
      style={phone ? { top: viewport.top, height: viewport.height || undefined } : undefined}
      className={`relative mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col overflow-hidden rounded-xl border border-zinc-200/80 bg-white shadow-2xs max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-40 max-sm:max-w-none max-sm:rounded-none max-sm:border-0 max-sm:shadow-none ${
        composerExiting ? "pointer-events-none" : ""
      }`}
    >
      {successPayload ? (
        <ComposerSendSuccessLayer
          kind={successPayload.kind}
          title={successPayload.title}
          detail={successPayload.detail}
          subject={successPayload.subject}
          attachmentsCount={successPayload.attachmentsCount}
          exiting={reply.celebrationExiting}
          progressDurationMs={TICKET_REPLY_SEND_CELEBRATION_MS - 650}
          fillPanel
        />
      ) : (
        <>
          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-4 py-2.5 sm:px-5 sm:py-3.5">
            <div className={dialogHeaderStackClass}>
              <p className="font-heading text-[11px] font-semibold tracking-[0.02em] tabular-nums text-subtle max-sm:hidden">
                {ticket.number}
              </p>
              <h2 className="truncate font-heading text-[17px] font-bold tracking-[-0.01em] text-ink">
                Re: {ticket.subject}
              </h2>
              <p className="truncate text-[12px] text-subtle">
                <span className="font-heading tabular-nums sm:hidden">{ticket.number} · </span>
                Para <span className="font-medium text-ink">{reply.recipientEmail}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => !reply.sending && !reply.celebrating && reply.close()}
              aria-label="Cerrar el editor (Esc)"
              disabled={reply.celebrating}
              className="-mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-subtle outline-none
                transition-colors hover:bg-fill hover:text-ink focus-visible:ring-3 focus-visible:ring-brand-red/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-1 py-2">
            <LazyBlockEditor
              key={reply.editorKey}
              initialContent={reply.blocks ?? undefined}
              onChange={reply.changeBlocks}
              placeholder="Escribe tu respuesta para el cliente…"
            />
          </div>

          <div className="shrink-0 space-y-2.5 border-t border-line bg-canvas/40 px-4 py-2.5 sm:px-5 sm:py-3">
            <TicketPendingFileList
              files={reply.attachments}
              onChange={reply.setAttachments}
              variant="inline"
              layout="wrap"
            />

            <div className="flex flex-wrap items-center gap-2">
              <input
                id="reply-attachment-input"
                type="file"
                multiple
                className="hidden"
                onChange={(event) => {
                  reply.pickFiles(event.target);
                  if (reply.sendError) reply.clearSendError();
                }}
              />
              <ReplyAttachLabel showing={reply.attachFeedback.isShowing} exiting={reply.attachFeedback.isExiting} />
              <CannedPicker onPick={reply.insertCanned} variableContext={reply.cannedVariableContext} iconOnlyOnPhone />
              <span className="hidden text-[11px] text-faint sm:inline">{SEND_SHORTCUT} para enviar</span>

              <div className="ml-auto flex shrink-0 items-center gap-2">
                {/* En teléfono la X de arriba ya cierra el editor: una fila basta y sobra sitio para escribir. */}
                <Button type="button" variant="secondary" disabled={reply.sending} onClick={reply.close} className="max-sm:hidden">
                  Cancelar
                </Button>
                <Button
                  type="button"
                  isLoading={reply.sending}
                  disabled={(!reply.ready && !reply.sendError) || reply.celebrating}
                  tone={reply.sendError ? "ink" : "primary"}
                  toneLabel={reply.sendError}
                  onClick={reply.send}
                >
                  <Send className="h-[15px] w-[15px]" />
                  Enviar respuesta
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return phone ? createPortal(composer, document.body) : composer;
}

function ReplyAttachLabel({ showing, exiting }: { showing: boolean; exiting: boolean }) {
  const className = showing ? (exiting ? attachExitingLabelClass : attachSuccessLabelClass) : attachLabelClass;
  return (
    <label htmlFor="reply-attachment-input" className={className}>
      {showing ? (
        <span className={`inline-flex items-center gap-1.5 ${exiting ? "animate-plf-check-out" : "animate-plf-check-in"}`}>
          <span className="flex size-3.5 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 animate-plf-check-breathe">
            <AnimatedCheckIcon size={11} strokeWidth={3} />
          </span>
          <span>¡Adjuntado!</span>
        </span>
      ) : (
        <>
          <Paperclip className="h-3.5 w-3.5" />
          <span className="max-sm:sr-only">Adjuntar</span>
        </>
      )}
    </label>
  );
}
