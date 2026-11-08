import { useEffect, useState } from "react";
import { pageSelectionState, togglePageIds, toggleSelectedId } from "../lib/listSelection";

interface UseVisibleRowSelectionOptions<T extends { id: number }> {
  rows: T[];
  /** Filas que admiten casilla; por defecto, todas. */
  selectable?: T[];
  /** Con un diálogo abierto, Escape es del diálogo y no suelta la selección. */
  escapeBlocked: boolean;
  /** Se llama, durante el render, cuando la selección se descarta por cambiar las filas. */
  onReset?: () => void;
}

/** Selección en lote de las filas a la vista; se descarta si cambian, para no alcanzar a nadie que ya no se ve. */
export function useVisibleRowSelection<T extends { id: number }>({
  rows,
  selectable = rows,
  escapeBlocked,
  onReset,
}: UseVisibleRowSelectionOptions<T>) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const visibleIdsKey = rows.map((row) => row.id).join(",");
  const [lastVisibleIdsKey, setLastVisibleIdsKey] = useState(visibleIdsKey);
  if (visibleIdsKey !== lastVisibleIdsKey) {
    setLastVisibleIdsKey(visibleIdsKey);
    setSelectedIds([]);
    onReset?.();
  }

  const selectableIds = selectable.map((row) => row.id);
  const selected = selectable.filter((row) => selectedIds.includes(row.id));
  const pageState = pageSelectionState(selectableIds, selectedIds);

  useEffect(() => {
    if (selected.length === 0) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !escapeBlocked) setSelectedIds([]);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selected.length, escapeBlocked]);

  return {
    selectedIds,
    selected,
    pageState,
    toggleSelection: (id: number) => setSelectedIds((previous) => toggleSelectedId(previous, id)),
    toggleAllOnPage: () => setSelectedIds((previous) => togglePageIds(previous, selectableIds, pageState === true)),
    clearSelection: () => setSelectedIds([]),
  };
}
