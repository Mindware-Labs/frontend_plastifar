import { useEffect, useState } from "react";
import { pageSelectionState, togglePageSelection } from "./ticketListModel";

/** Tickets marcados para acciones en lote; Escape suelta la selección salvo con un diálogo abierto. */
export function useTicketSelection(visibleIds: number[], escapeBlocked: boolean) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());
  const pageState = pageSelectionState(visibleIds, selectedIds);
  const isSelecting = selectedIds.size > 0;

  useEffect(() => {
    if (!isSelecting) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !escapeBlocked) setSelectedIds(new Set());
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isSelecting, escapeBlocked]);

  function toggleSelect(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function togglePage() {
    setSelectedIds((prev) => togglePageSelection(prev, visibleIds, pageState === true));
  }

  return {
    selectedIds,
    isSelecting,
    pageState,
    toggleSelect,
    togglePage,
    clearSelection: () => setSelectedIds(new Set()),
  };
}
