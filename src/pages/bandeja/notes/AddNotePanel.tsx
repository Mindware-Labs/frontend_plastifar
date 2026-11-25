import { StickyNote } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { emailsApi } from "../../../api/emails";
import { AppleMotionBlock } from "../../../components/ui/AppleMotionBlock";
import { TEXTAREA_ONE_LINE_MIN_PX } from "../../../components/ui/Field";
import { useReceipts } from "../../../context/useReceipts";
import { useAppleListMotion } from "../../../hooks/useAppleListMotion";
import { autoResizeTextarea } from "../../../lib/autoResizeTextarea";
import type { EmailNoteResponse } from "../../../types/api";
import { COMPOSER_FIELD_ENTER_MS, COMPOSER_FIELD_EXIT_MS } from "../useComposerFieldMotion";
import { NoteDraftForm } from "./NoteDraftForm";
import { useNoteDraft } from "./useNoteDraft";

const FORM_KEY = "add-note-panel-form";

interface AddNotePanelProps {
  emailId: number;
  onNoteAdded: (note: EmailNoteResponse) => void;
}

/** El creador se mantiene al pie de la conversación, donde estaba antes. */
export function AddNotePanel({ emailId, onNoteAdded }: AddNotePanelProps) {
  const receipts = useReceipts();
  const { draft, setDraft, busy, error, submit } = useNoteDraft();
  const [open, setOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const formKeys = useMemo(() => (open ? [FORM_KEY] : []), [open]);
  const formMotion = useAppleListMotion(formKeys, {
    minItems: 0,
    enterMs: COMPOSER_FIELD_ENTER_MS,
    exitMs: COMPOSER_FIELD_EXIT_MS,
  });

  const closeForm = (afterClose?: () => void) => {
    formMotion.requestRemove(FORM_KEY, () => {
      setOpen(false);
      setDraft("");
      afterClose?.();
    });
  };

  function toggleForm() {
    if (open) {
      closeForm();
      return;
    }
    if (formMotion.isExiting(FORM_KEY)) return;
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => {
      textareaRef.current?.focus();
      autoResizeTextarea(textareaRef.current, TEXTAREA_ONE_LINE_MIN_PX);
    }, 120);
    return () => window.clearTimeout(id);
  }, [open]);

  useLayoutEffect(() => {
    if (open) autoResizeTextarea(textareaRef.current, TEXTAREA_ONE_LINE_MIN_PX);
  }, [open, draft]);

  const add = () =>
    void submit(async (body) => {
      const newNote = await emailsApi.addNote(emailId, body);
      receipts.done({ action: "agregar-nota", title: "Nota agregada" });
      closeForm(() => onNoteAdded(newNote));
    });

  return (
    <div className="shrink-0 border-t border-zinc-100 bg-white">
      <button
        type="button"
        onClick={toggleForm}
        className="group flex w-full items-center justify-between px-4 py-2 text-left outline-none transition-colors hover:bg-zinc-50/80 select-none cursor-pointer"
      >
        <div className="flex items-center gap-2 text-zinc-500 group-hover:text-zinc-800 transition-colors">
          <StickyNote className="size-3.5 text-zinc-400 group-hover:text-zinc-600 transition-colors" />
          <span className="text-[12px] font-medium">{open ? "Cerrar nota interna" : "Agregar nota interna…"}</span>
        </div>
        <span className="text-[11px] font-medium text-zinc-400 group-hover:text-zinc-600 transition-colors">
          {open ? "Ocultar" : <span className="max-sm:hidden">Ctrl+Enter</span>}
        </span>
      </button>

      {open && (
        <AppleMotionBlock phase={formMotion.phaseFor(FORM_KEY)} rowPreset="composer">
          <NoteDraftForm
            variant="panel"
            textareaRef={textareaRef}
            draft={draft}
            onDraftChange={setDraft}
            error={error}
            busy={busy}
            onSubmit={add}
            onCancel={() => closeForm()}
          />
        </AppleMotionBlock>
      )}
    </div>
  );
}
