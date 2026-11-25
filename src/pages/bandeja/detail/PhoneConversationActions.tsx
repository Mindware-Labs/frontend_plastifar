import { CornerUpLeft, Forward, StickyNote, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { emailsApi } from "../../../api/emails";
import { useReceipts } from "../../../context/useReceipts";
import { autoResizeTextarea } from "../../../lib/autoResizeTextarea";
import type { EmailNoteResponse } from "../../../types/api";
import { useNoteDraft } from "../notes/useNoteDraft";
import { COMPOSER_OPENER_CLASS } from "./detailStyles";
import type { ComposerMode } from "./replyComposerRules";

const NOTE_MAX_LENGTH = 4000;
/** Desde aquí se muestra el contador de caracteres. */
const COUNTER_FROM = 3500;
/** Alto de dos líneas con el relleno del campo. */
const NOTE_MIN_PX = 76;
/** Tope para que, con el teclado abierto, el formulario no se coma toda la pantalla. */
const NOTE_MAX_PX = 150;

interface PhoneConversationActionsProps {
  emailId: number;
  /** Agregar notas exige mail.manage. */
  canNote: boolean;
  /** Responder y reenviar exigen mail.send. */
  canReply: boolean;
  /** Lo enviado no se responde: solo queda reenviar. */
  outbound: boolean;
  senderLabel: string;
  onOpenComposer: (mode: ComposerMode) => void;
  onNoteAdded: (note: EmailNoteResponse) => void;
}

/**
 * Pie de la conversación en teléfono: Responder, Reenviar y Nota en una sola fila; al tocar Nota la fila
 * se convierte en un formulario compacto que sube con el teclado, sin ocupar sitio junto al cuerpo del correo.
 */
export function PhoneConversationActions({
  emailId,
  canNote,
  canReply,
  outbound,
  senderLabel,
  onOpenComposer,
  onNoteAdded,
}: PhoneConversationActionsProps) {
  const receipts = useReceipts();
  const { draft, setDraft, busy, error, submit } = useNoteDraft();
  const [noting, setNoting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!noting) return;
    const id = window.setTimeout(() => textareaRef.current?.focus(), 160);
    return () => window.clearTimeout(id);
  }, [noting]);

  useLayoutEffect(() => {
    if (noting) autoResizeTextarea(textareaRef.current, NOTE_MIN_PX, NOTE_MAX_PX);
  }, [noting, draft]);

  function closeNote() {
    setNoting(false);
    setDraft("");
  }

  const save = () =>
    void submit(async (body) => {
      const note = await emailsApi.addNote(emailId, body);
      receipts.done({ action: "agregar-nota", title: "Nota agregada" });
      onNoteAdded(note);
      closeNote();
    });

  if (noting) {
    return (
      <div className="animate-plf-tabs-in rounded-xl border border-amber-200/80 bg-amber-50/50 p-2.5">
        <div className="mb-2 flex items-center gap-2.5">
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-100/90 text-amber-700 shadow-2xs"
          >
            <StickyNote className="size-4" />
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-[13.5px] font-semibold text-zinc-900">Nota interna</p>
            <p className="text-[11.5px] text-amber-900/70">Solo la ve tu equipo</p>
          </div>
          <button
            type="button"
            onClick={closeNote}
            aria-label="Cerrar la nota"
            className="-mr-1 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-zinc-500 outline-none transition-colors active:bg-amber-100/80 focus-visible:ring-2 focus-visible:ring-amber-400/30"
          >
            <X className="size-5" />
          </button>
        </div>

        <textarea
          ref={textareaRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              save();
            }
          }}
          placeholder="Escribe una nota para el equipo…"
          rows={2}
          maxLength={NOTE_MAX_LENGTH}
          className="block w-full resize-none overflow-y-auto rounded-lg border border-amber-200/80 bg-white px-3 py-2.5 text-[16px] leading-relaxed text-ink shadow-2xs outline-none transition-[border-color,box-shadow] placeholder:text-faint focus:border-amber-400 focus:ring-3 focus:ring-amber-300/25"
        />

        {error && <p className="mt-1.5 text-[12.5px] font-medium text-brand-red-dark">{error}</p>}
        {draft.length >= COUNTER_FROM && (
          <p className="mt-1 text-right text-[11.5px] tabular-nums text-zinc-400">
            {draft.length}/{NOTE_MAX_LENGTH}
          </p>
        )}

        <button
          type="button"
          onClick={save}
          disabled={busy || !draft.trim()}
          className="mt-2 flex h-11 w-full cursor-pointer items-center justify-center rounded-lg border border-zinc-900 bg-zinc-900 text-[14px] font-semibold text-white shadow-2xs outline-none transition-all active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? "Guardando…" : "Guardar nota"}
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-stretch gap-2">
      {canReply && !outbound && (
        <button
          type="button"
          onClick={() => onOpenComposer("reply")}
          title={`Responder a ${senderLabel}`}
          className={`${COMPOSER_OPENER_CLASS} !w-auto flex-1 basis-0`}
        >
          <CornerUpLeft className="size-3.5 shrink-0 text-zinc-400" />
          Responder
        </button>
      )}
      {canReply && (
        <button
          type="button"
          onClick={() => onOpenComposer("forward")}
          title="Reenviar este correo a otra dirección"
          className={`${COMPOSER_OPENER_CLASS} !w-auto flex-1 basis-0`}
        >
          <Forward className="size-3.5 shrink-0 text-zinc-400" />
          Reenviar
        </button>
      )}
      {canNote && (
        <button
          type="button"
          onClick={() => setNoting(true)}
          aria-label="Agregar nota interna"
          title="Agregar nota interna: solo la ve tu equipo"
          className="flex h-11 min-w-0 flex-1 basis-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3.5 text-[13.5px] font-medium text-amber-950 shadow-2xs outline-none transition-all active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-amber-400/30"
        >
          <StickyNote className="size-3.5 shrink-0 text-amber-700" />
          Nota
        </button>
      )}
    </div>
  );
}
