import { useState } from "react";
import { emailsApi } from "../../../api/emails";
import { useReceipts } from "../../../context/useReceipts";
import type { EmailSummaryResponse } from "../../../types/api";
import { pruneStarOverrides, type FolderKey } from "./inboxModel";

interface UseStarOverridesOptions {
  rows: EmailSummaryResponse[];
  folder: FolderKey;
  selectedId: number | null;
  setSelectedId: (id: number | null) => void;
  refresh: () => void;
}

/** Estrella optimista: se pinta al instante y se descarta cuando la lista ya la trae del servidor. */
export function useStarOverrides({ rows, folder, selectedId, setSelectedId, refresh }: UseStarOverridesOptions) {
  const receipts = useReceipts();
  const [starOverrides, setStarOverrides] = useState<Record<number, boolean>>({});
  const [starPendingIds, setStarPendingIds] = useState<Set<number>>(() => new Set());

  const starKey = rows.map((row) => `${row.id}:${row.starred ? 1 : 0}`).join(",");
  const [prunedFor, setPrunedFor] = useState(starKey);
  if (prunedFor !== starKey) {
    setPrunedFor(starKey);
    const pruned = pruneStarOverrides(starOverrides, rows);
    if (pruned !== starOverrides) setStarOverrides(pruned);
  }

  const overrideStar = (id: number, starred: boolean) => {
    setStarOverrides((current) => ({ ...current, [id]: starred }));
  };

  async function toggleStar(id: number) {
    const target = rows.find((row) => row.id === id);
    if (!target || starPendingIds.has(id)) return;

    const nextStarred = !(starOverrides[id] ?? target.starred);
    overrideStar(id, nextStarred);
    setStarPendingIds((current) => new Set(current).add(id));

    if (folder === "starred" && !nextStarred && selectedId === id) {
      setSelectedId(null);
    }

    try {
      await emailsApi.toggleStar(id, nextStarred);
      receipts.done({
        action: nextStarred ? "destacar" : "quitar-destacado",
        title: nextStarred ? "Añadido a destacados" : "Quitado de destacados",
        detail: target.subject || (target.fromName ?? target.fromEmail),
      });
      refresh();
    } catch {
      setStarOverrides((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
      receipts.failed({ action: "destacar", title: "No se pudo actualizar destacados" });
    } finally {
      setStarPendingIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  }

  return { starOverrides, starPendingIds, overrideStar, toggleStar };
}
