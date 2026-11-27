import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Ref,
} from "react";
import { InternalNoteThread } from "../../components/notes/InternalNoteThread";
import { AppleMotionBlock } from "../../components/ui/AppleMotionBlock";
import { TEXTAREA_ONE_LINE_MIN_PX } from "../../components/ui/Field";
import { useAuth } from "../../context/useAuth";
import { useAppleListMotion } from "../../hooks/useAppleListMotion";
import { useDisclosureMotion } from "../../hooks/useDisclosureMotion";
import { autoResizeTextarea } from "../../lib/autoResizeTextarea";
import type { EmailNoteResponse } from "../../types/api";
import { toThreadNotes } from "./notes/conversationNotesModel";
import { NoteDraftForm } from "./notes/NoteDraftForm";
import { NotesPopover } from "./notes/NotesPopover";
import { NotesStackCard } from "./notes/NotesStackCard";
import { useEmailNotes } from "./notes/useEmailNotes";
import { useNoteDraft } from "./notes/useNoteDraft";
import { COMPOSER_FIELD_ENTER_MS, COMPOSER_FIELD_EXIT_MS } from "./useComposerFieldMotion";

interface ConversationNotesProps {
  emailId: number;
  /** Permite sincronizar la cantidad de notas con el exterior si se necesita. */
  onNotesCountChange?: (count: number) => void;
  /** Notas ya traídas con el correo: se pintan de entrada en vez de pedirlas aparte. */
  initialNotes?: EmailNoteResponse[];
  ref?: Ref<ConversationNotesHandle>;
}

export interface ConversationNotesHandle {
  appendNote: (note: EmailNoteResponse) => void;
}

const ADD_FORM_KEY = "popover-add-form";

/** Notas internas sobre la fecha del correo; el panel desplegado muestra el hilo y permite agregar más. */
export function ConversationNotes({ emailId, onNotesCountChange, initialNotes, ref }: ConversationNotesProps) {
  const { user } = useAuth();
  const { notes, appendNote, addNote, reply } = useEmailNotes(emailId, onNotesCountChange, initialNotes);
  const { draft, setDraft, busy, error, submit } = useNoteDraft();
  const [open, setOpen] = useState(false);
  const [originX, setOriginX] = useState(0);
  const [showAddForm, setShowAddForm] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { mounted, exiting, ref: popoverRef } = useDisclosureMotion<HTMLDivElement>(open);

  const addFormKeys = useMemo(() => (showAddForm ? [ADD_FORM_KEY] : []), [showAddForm]);
  const addFormMotion = useAppleListMotion(addFormKeys, {
    minItems: 0,
    enterMs: COMPOSER_FIELD_ENTER_MS,
    exitMs: COMPOSER_FIELD_EXIT_MS,
  });

  useImperativeHandle(ref, () => ({ appendNote }), [appendNote]);

  const closeAddForm = () => {
    addFormMotion.requestRemove(ADD_FORM_KEY, () => {
      setShowAddForm(false);
      setDraft("");
    });
  };

  const closePopover = useCallback(() => setOpen(false), []);

  function togglePopover() {
    if (open) {
      closePopover();
      return;
    }
    // El panel va pegado al borde derecho: el origen se mide desde ahí hasta el centro de la tarjeta.
    setOriginX((triggerRef.current?.offsetWidth ?? 0) / 2);
    setShowAddForm(false);
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        closePopover();
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closePopover();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, closePopover]);

  // Enfoca y mide el texto al abrir el formulario; también al cambiar las notas con el formulario abierto.
  useEffect(() => {
    if (open && (notes?.length === 0 || showAddForm)) {
      setTimeout(() => {
        textareaRef.current?.focus();
        autoResizeTextarea(textareaRef.current, TEXTAREA_ONE_LINE_MIN_PX);
      }, 80);
    }
  }, [open, showAddForm, notes]);

  useLayoutEffect(() => {
    if (open && (notes?.length === 0 || showAddForm)) {
      autoResizeTextarea(textareaRef.current, TEXTAREA_ONE_LINE_MIN_PX);
    }
  }, [open, showAddForm, notes, draft]);

  const handleAdd = () =>
    void submit(async (body) => {
      await addNote(body);
      closeAddForm();
    });

  const count = notes?.length ?? 0;
  if (count === 0 || !notes) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className={`relative z-30 flex flex-col items-end max-sm:items-stretch ${count >= 3 ? "mb-3" : count >= 2 ? "mb-2" : "mb-1.5"}`}
    >
      <NotesStackCard
        ref={triggerRef}
        latestNote={notes[notes.length - 1]}
        count={count}
        open={open}
        onToggle={togglePopover}
      />

      {mounted && (
        <NotesPopover
          ref={popoverRef}
          exiting={exiting}
          originX={originX}
          count={count}
          canAdd={!showAddForm}
          onAdd={() => setShowAddForm(true)}
          onClose={closePopover}
        >
          <div className="max-h-64 overflow-y-auto pr-0.5">
            <InternalNoteThread
              density="compact"
              notes={toThreadNotes(notes)}
              currentStaffId={user?.staffId}
              canReply={Boolean(user)}
              onReply={reply}
            />
          </div>

          {showAddForm && (
            <AppleMotionBlock
              phase={addFormMotion.phaseFor(ADD_FORM_KEY)}
              rowPreset="composer"
              className="mt-3 border-t border-zinc-100 pt-2.5"
            >
              <NoteDraftForm
                variant="popover"
                textareaRef={textareaRef}
                draft={draft}
                onDraftChange={setDraft}
                error={error}
                busy={busy}
                onSubmit={handleAdd}
                onCancel={closeAddForm}
              />
            </AppleMotionBlock>
          )}
        </NotesPopover>
      )}
    </div>
  );
}
