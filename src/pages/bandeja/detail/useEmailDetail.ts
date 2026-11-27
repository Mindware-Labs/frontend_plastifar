import { useEffect, useState } from "react";
import { ApiError } from "../../../api/client";
import { emailsApi } from "../../../api/emails";
import { useEmailCounts } from "../../../context/useEmailCounts";
import type { EmailDetailResponse, EmailNoteResponse } from "../../../types/api";
import type { EmailLinkedTask } from "../../../types/tasks";

/** El correo abierto, sus notas y sus tareas ligadas; se recarga cuando la bandeja avisa de cambios. */
export function useEmailDetail(emailId: number, canSeeLinkedTasks: boolean) {
  const [email, setEmail] = useState<EmailDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<EmailNoteResponse[] | null>(null);
  const [notesCount, setNotesCount] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [linkedTasks, setLinkedTasks] = useState<EmailLinkedTask[] | null>(null);
  const [linkedTasksKey, setLinkedTasksKey] = useState(0);
  const { onInboxChanged } = useEmailCounts();

  useEffect(() => {
    let cancelled = false;
    emailsApi
      .get(emailId)
      .then((data) => {
        if (!cancelled) setEmail(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : "No se pudo cargar el correo");
      });
    emailsApi
      .notes(emailId)
      .then((list) => {
        if (cancelled) return;
        setNotes(list);
        setNotesCount(list.length);
      })
      .catch(() => {
        if (cancelled) return;
        setNotes([]);
        setNotesCount(0);
      });
    return () => {
      cancelled = true;
    };
  }, [emailId, reloadKey]);

  useEffect(() => {
    if (!canSeeLinkedTasks) return;
    let cancelled = false;
    emailsApi
      .linkedTasks(emailId)
      .then((items) => {
        if (!cancelled) setLinkedTasks(items);
      })
      .catch(() => {
        if (!cancelled) setLinkedTasks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [emailId, linkedTasksKey, canSeeLinkedTasks]);

  useEffect(() => onInboxChanged(() => setReloadKey((current) => current + 1)), [onInboxChanged]);

  return {
    email,
    setEmail,
    error,
    // Todo lo que pinta la primera vista ya llegó: el panel entra una sola vez, sin reacomodarse después.
    ready: email !== null && notes !== null && (!canSeeLinkedTasks || linkedTasks !== null),
    notes,
    notesCount,
    setNotesCount,
    // Sin permiso no se piden ni se muestran: la lista se trata como vacía.
    linkedTasks: canSeeLinkedTasks ? (linkedTasks ?? []) : [],
    refreshLinkedTasks: () => setLinkedTasksKey((key) => key + 1),
  };
}
