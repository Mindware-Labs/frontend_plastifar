import { Plus, StickyNote } from "lucide-react";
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
  const panelRef = useRef<HTMLDivElement>(null);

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
      // Teléfono: el formulario queda a la vista aunque esté al pie de una conversación larga.
      if (window.matchMedia("(max-width: 639px)").matches) {
        panelRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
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
    <div
      ref={panelRef}
      className="shrink-0 border-t border-zinc-100 bg-white max-sm:mx-4 max-sm:my-3 max-sm:overflow-hidden max-sm:rounded-xl max-sm:border max-sm:border-amber-200/80 max-sm:bg-amber-50/40"
    >
      <button
        type="button"
        onClick={toggleForm}
        className="group flex w-full items-center justify-between px-4 py-2 text-left outline-none transition-colors hover:bg-zinc-50/80 select-none cursor-pointer max-sm:gap-3 max-sm:px-3 max-sm:py-3 max-sm:hover:bg-transparent"
      >
        <div className="flex min-w-0 items-center gap-2 text-zinc-500 group-hover:text-zinc-800 transition-colors max-sm:gap-3">
          <span className="flex shrink-0 items-center justify-center max-sm:size-9 max-sm:rounded-lg max-sm:bg-amber-100/90 max-sm:text-amber-700 max-sm:shadow-2xs">
            <StickyNote className="size-3.5 text-zinc-400 group-hover:text-zinc-600 transition-colors max-sm:size-4 max-sm:text-amber-700" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-[12px] font-medium max-sm:text-[14px] max-sm:font-semibold max-sm:text-zinc-900">
              {open ? "Cerrar nota interna" : "Agregar nota interna…"}
            </span>
            <span className="hidden text-[12px] font-normal text-amber-900/70 max-sm:block">Solo la ve tu equipo</span>
          </span>
        </div>
        <span className="shrink-0 text-[11px] font-medium text-zinc-400 group-hover:text-zinc-600 transition-colors">
          {open ? (
            "Ocultar"
          ) : (
            <>
              <span className="max-sm:hidden">Ctrl+Enter</span>
              <Plus aria-hidden className="hidden size-5 text-amber-700 max-sm:block" />
            </>
          )}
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
