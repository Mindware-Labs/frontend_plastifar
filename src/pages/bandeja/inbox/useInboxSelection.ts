import { useEffect, useRef, useState } from "react";
import type { EmailSummaryResponse } from "../../../types/api";
import { pageCheckState, toggleCheckedIds } from "./inboxModel";

/** Conversaciones marcadas para acciones masivas; solo cuentan las que están en pantalla. */
export function useInboxSelection(rows: EmailSummaryResponse[], escapeBlocked: boolean) {
  const [checked, setChecked] = useState<Set<number>>(() => new Set());
  const lastToggled = useRef<number | null>(null);
  const rowIds = rows.map((email) => email.id);

  // Lo marcado que ya no esta en pantalla (cambio de pagina, de carpeta o de filtro) deja de contar.
  const visibleKey = rowIds.join(",");
  const [prunedFor, setPrunedFor] = useState(visibleKey);
  if (prunedFor !== visibleKey) {
    setPrunedFor(visibleKey);
    const visible = new Set(rowIds);
    const kept = new Set([...checked].filter((id) => visible.has(id)));
    if (kept.size !== checked.size) setChecked(kept);
  }

  // Escape suelta la selección, salvo que haya una confirmación abierta.
  useEffect(() => {
    if (checked.size === 0) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !escapeBlocked) setChecked(new Set());
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [checked.size, escapeBlocked]);

  /** Shift extiende la marca desde la ultima fila tocada, como en cualquier lista de archivos. */
  function toggleChecked(email: EmailSummaryResponse, shiftKey: boolean) {
    const anchorId = lastToggled.current;
    lastToggled.current = email.id;
    setChecked((current) => toggleCheckedIds(current, rowIds, email.id, anchorId, shiftKey));
  }

  const pageState = pageCheckState(rowIds, checked);

  function togglePage() {
    setChecked(pageState === true ? new Set() : new Set(rowIds));
  }

  return { checked, setChecked, clearChecked: () => setChecked(new Set()), toggleChecked, pageState, togglePage };
}
