import { useCallback, useEffect, useState } from "react";
import { emailsApi } from "../../../api/emails";
import { useReceipts } from "../../../context/useReceipts";
import type { EmailNoteResponse } from "../../../types/api";
import { mergeNotes, withNote } from "./conversationNotesModel";

/** Notas internas del correo; cada cambio informa la nueva cantidad a quien la necesite. */
export function useEmailNotes(
  emailId: number,
  onNotesCountChange?: (count: number) => void,
  initialNotes?: EmailNoteResponse[],
) {
  const receipts = useReceipts();
  const [notes, setNotes] = useState<EmailNoteResponse[] | null>(initialNotes ?? null);
  // Las que trae el panel con el correo no se piden otra vez: así llegan juntas y la cabecera no salta.
  const [preloaded] = useState(initialNotes !== undefined);

  useEffect(() => {
    if (preloaded) return;
    let cancelled = false;
    emailsApi
      .notes(emailId)
      .then((list) => {
        if (!cancelled) {
          setNotes((prev) => {
            const merged = mergeNotes(list, prev);
            onNotesCountChange?.(merged.length);
            return merged;
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setNotes([]);
          onNotesCountChange?.(0);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [emailId, onNotesCountChange, preloaded]);

  /** Suma una nota creada fuera de este componente, como el creador del pie. */
  const appendNote = useCallback(
    (note: EmailNoteResponse) => {
      setNotes((prev) => {
        const list = prev ?? [];
        const next = withNote(list, note);
        if (next === list) return prev;
        onNotesCountChange?.(next.length);
        return next;
      });
    },
    [onNotesCountChange],
  );

  async function addNote(body: string) {
    const newNote = await emailsApi.addNote(emailId, body);
    const nextNotes = [...(notes ?? []), newNote];
    setNotes(nextNotes);
    onNotesCountChange?.(nextNotes.length);
    receipts.done({ action: "agregar-nota", title: "Nota agregada" });
  }

  async function reply(parentId: number, body: string) {
    const created = await emailsApi.addNote(emailId, body, parentId);
    receipts.done({ action: "responder-nota", title: "Respuesta agregada" });
    setNotes((prev) => {
      const next = mergeNotes(prev ?? [], [created]);
      onNotesCountChange?.(next.length);
      return next;
    });
  }

  return { notes, appendNote, addNote, reply };
}
