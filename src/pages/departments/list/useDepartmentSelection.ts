import { useMemo, useState } from "react";
import type { DepartmentResponse } from "../../../types/api";
import { pageSelectionState, toggleSelectedId, togglePageSelection } from "./departmentListModel";

/**
 * Selección múltiple de departamentos entre páginas, con el estado de la casilla
 * de la página visible. Se vacía cuando cambian los filtros (`resetKey`): una
 * acción en bloque no puede alcanzar departamentos que ya no se ven.
 */
export function useDepartmentSelection(rows: DepartmentResponse[], resetKey: string) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [lastResetKey, setLastResetKey] = useState(resetKey);
  if (resetKey !== lastResetKey) {
    setLastResetKey(resetKey);
    if (selectedIds.size > 0) setSelectedIds(new Set());
  }

  const pageIds = useMemo(() => rows.map((d) => d.id), [rows]);
  const pageState = useMemo(() => pageSelectionState(pageIds, selectedIds), [pageIds, selectedIds]);

  return {
    selectedIds,
    pageState,
    togglePage: () => setSelectedIds((prev) => togglePageSelection(prev, pageIds)),
    toggleSelect: (id: number) => setSelectedIds((prev) => toggleSelectedId(prev, id)),
    clearSelection: () => setSelectedIds(new Set()),
  };
}
