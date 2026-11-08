/** Selección de la página visible sobre la lista de ids marcados: ninguna, parte o toda. */
export function pageSelectionState(rowIds: readonly number[], selectedIds: readonly number[]): boolean | "mixed" {
  const allSelected = rowIds.length > 0 && rowIds.every((id) => selectedIds.includes(id));
  if (allSelected) return true;
  return rowIds.some((id) => selectedIds.includes(id)) ? "mixed" : false;
}

export function toggleSelectedId(selectedIds: readonly number[], id: number): number[] {
  return selectedIds.includes(id) ? selectedIds.filter((entry) => entry !== id) : [...selectedIds, id];
}

/** Con la página entera marcada la desmarca; si no, la añade sin duplicar. */
export function togglePageIds(selectedIds: readonly number[], rowIds: readonly number[], unselect: boolean): number[] {
  if (unselect) return selectedIds.filter((id) => !rowIds.includes(id));
  const ids = new Set(selectedIds);
  for (const id of rowIds) ids.add(id);
  return [...ids];
}
