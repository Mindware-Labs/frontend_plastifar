import type { EmailNoteResponse } from "../../../types/api";

/** Une las notas traídas del servidor con las agregadas localmente, sin repetir y en orden de creación. */
export function mergeNotes(fetched: EmailNoteResponse[], local: EmailNoteResponse[] | null): EmailNoteResponse[] {
  if (!local?.length) return fetched;
  const byId = new Map(fetched.map((note) => [note.id, note]));
  for (const note of local) {
    if (!byId.has(note.id)) byId.set(note.id, note);
  }
  return [...byId.values()].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

/** Agrega la nota al final; si ya estaba devuelve la misma lista. */
export function withNote(list: EmailNoteResponse[], note: EmailNoteResponse): EmailNoteResponse[] {
  if (list.some((item) => item.id === note.id)) return list;
  return [...list, note];
}

/** Forma que espera el hilo de notas internas. */
export function toThreadNotes(notes: EmailNoteResponse[]) {
  return notes.map((note) => ({
    id: note.id,
    parentId: note.parentId ?? null,
    authorStaffId: note.staffId,
    authorName: note.authorName,
    body: note.body,
    createdAt: note.createdAt,
  }));
}

export function formatNoteTime(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const diffMs = Math.max(0, now.getTime() - date.getTime());
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) return "ahora";
  if (diffMinutes < 60) return `hace ${diffMinutes}m`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `hace ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "ayer";
  if (diffDays < 7) return `hace ${diffDays}d`;
  return date.toLocaleDateString("es-419", { day: "2-digit", month: "short" });
}
