import type { EmailBulkAction, EmailListResponse } from "../../../types/api";

export type FolderKey = "inbox" | "archived" | "starred" | "trash" | "sent";
export type TicketFilter = "todos" | "sin-ticket" | "sin-responder" | "mios";

export const FOLDER_META: Record<FolderKey, { title: string; emptyText: string }> = {
  inbox: { title: "Bandeja", emptyText: "Todavía no llegó ningún correo." },
  starred: { title: "Destacados", emptyText: "No tienes correos destacados. Marca cualquier correo con la estrella para encontrarlo aquí." },
  archived: { title: "Archivados", emptyText: "No hay correos archivados." },
  trash: { title: "Papelera", emptyText: "La papelera está vacía." },
  sent: { title: "Enviados", emptyText: "Todavía no enviaste ningún correo." },
};

export interface TicketFilterOption {
  key: TicketFilter;
  label: string;
  countKey: keyof EmailListResponse["counts"];
}

/** Pestañas siempre visibles sobre la lista. */
export const PRIMARY_FILTERS: TicketFilterOption[] = [
  { key: "todos", label: "Todos", countKey: "all" },
  { key: "sin-responder", label: "Pendientes", countKey: "unanswered" },
];

/** Vistas del menú «Más». */
export const SECONDARY_FILTERS: TicketFilterOption[] = [
  { key: "sin-ticket", label: "Sin ticket", countKey: "unlinked" },
  { key: "mios", label: "Míos", countKey: "mine" },
];

export function conversationCount(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? `conversación ${singular}` : `conversaciones ${plural}`}`;
}

export interface BulkMeta {
  /** Clave de fusion de los recibos: dos archivados seguidos se cuentan juntos. */
  receipt: string;
  done: (count: number) => string;
  failed: string;
  undo?: { action: EmailBulkAction; label: string };
  /** La conversacion abierta deja de pertenecer a la carpeta: se cierra el panel. */
  closesOpen: boolean;
}

export const BULK: Record<EmailBulkAction, BulkMeta> = {
  archive: {
    receipt: "archivar",
    done: (n) => conversationCount(n, "archivada", "archivadas"),
    failed: "No se pudo archivar",
    undo: { action: "restore", label: "Devolver a la bandeja" },
    closesOpen: true,
  },
  star: {
    receipt: "destacar",
    done: (n) => conversationCount(n, "destacada", "destacadas"),
    failed: "No se pudo destacar",
    undo: { action: "unstar", label: "Quitar de destacados" },
    closesOpen: false,
  },
  unstar: {
    receipt: "quitar-destacado",
    done: (n) => conversationCount(n, "quitada de destacados", "quitadas de destacados"),
    failed: "No se pudo quitar de destacados",
    undo: { action: "star", label: "Destacar" },
    closesOpen: false,
  },
  trash: {
    receipt: "papelera",
    done: (n) => conversationCount(n, "movida a la papelera", "movidas a la papelera"),
    failed: "No se pudo mover a la papelera",
    undo: { action: "restore", label: "Devolver a la bandeja" },
    closesOpen: true,
  },
  restore: {
    receipt: "restaurar",
    done: (n) => conversationCount(n, "devuelta a la bandeja", "devueltas a la bandeja"),
    failed: "No se pudo restaurar",
    closesOpen: true,
  },
  read: {
    receipt: "leer",
    done: (n) => conversationCount(n, "marcada como leída", "marcadas como leídas"),
    failed: "No se pudo marcar como leído",
    undo: { action: "unread", label: "Marcar no leídas" },
    closesOpen: false,
  },
  unread: {
    receipt: "no-leer",
    done: (n) => conversationCount(n, "marcada como no leída", "marcadas como no leídas"),
    failed: "No se pudo marcar como no leído",
    undo: { action: "read", label: "Marcar leídas" },
    closesOpen: false,
  },
  delete: {
    receipt: "eliminar",
    done: (n) => conversationCount(n, "eliminada definitivamente", "eliminadas definitivamente"),
    failed: "No se pudo eliminar",
    closesOpen: true,
  },
};

/** En Destacados, quitar la estrella también saca la conversación de la carpeta. */
export function bulkClosesOpen(action: EmailBulkAction, folder: FolderKey): boolean {
  return BULK[action].closesOpen || (folder === "starred" && action === "unstar");
}

export function deleteConfirmText(count: number): string {
  const lead = count === 1 ? "Se borrará la conversación seleccionada" : `Se borrarán las ${count} conversaciones seleccionadas`;
  return `${lead} con sus adjuntos. Las que pertenecen a un ticket se conservan como historial del caso. Esto no se puede deshacer.`;
}

export function emptyTrashConfirmText(total: number): string {
  const lead =
    total === 1
      ? "Se eliminará definitivamente la única conversación que hay"
      : `Se eliminarán definitivamente las ${total} conversaciones que hay`;
  return `${lead} en la papelera, con sus adjuntos. Las que pertenecen a un ticket se conservan como historial del caso. Esto no se puede deshacer.`;
}

export function emptyTrashReceiptDetail(result: { deleted: number; kept: number }): string {
  return result.kept > 0
    ? `${result.deleted} eliminadas · ${result.kept} con ticket se conservan`
    : conversationCount(result.deleted, "eliminada", "eliminadas");
}

/** Marca o desmarca una fila; con Shift extiende desde la última tocada hasta esta. */
export function toggleCheckedIds(
  current: ReadonlySet<number>,
  rowIds: readonly number[],
  id: number,
  anchorId: number | null,
  shiftKey: boolean,
): Set<number> {
  const next = new Set(current);
  const index = rowIds.indexOf(id);
  const anchor = anchorId === null ? -1 : rowIds.indexOf(anchorId);

  if (shiftKey && anchor >= 0 && index >= 0) {
    const [start, end] = anchor < index ? [anchor, index] : [index, anchor];
    const adding = !current.has(id);
    for (let at = start; at <= end; at += 1) {
      if (adding) next.add(rowIds[at]);
      else next.delete(rowIds[at]);
    }
    return next;
  }

  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

export function pageCheckState(rowIds: readonly number[], checked: ReadonlySet<number>): boolean | "mixed" {
  const pageChecked = rowIds.filter((id) => checked.has(id)).length;
  return pageChecked === 0 ? false : pageChecked === rowIds.length ? true : "mixed";
}

/** Descarta las estrellas optimistas que el servidor ya confirma; devuelve el mismo objeto si nada cambia. */
export function pruneStarOverrides(
  current: Record<number, boolean>,
  rows: readonly { id: number; starred: boolean }[],
): Record<number, boolean> {
  if (Object.keys(current).length === 0) return current;
  const next = { ...current };
  let changed = false;
  for (const [idRaw, starred] of Object.entries(current)) {
    const id = Number(idRaw);
    const row = rows.find((email) => email.id === id);
    if (row && row.starred === starred) {
      delete next[id];
      changed = true;
    }
  }
  return changed ? next : current;
}
