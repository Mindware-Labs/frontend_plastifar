import type { DepartmentQuery, DepartmentType } from "../../../types/api";

export type ChipKey = "todos" | "activos" | "inactivos";
export type TypeKey = "todos" | DepartmentType;
export type PagedDepartmentQuery = DepartmentQuery & { page: number };
export type BulkAction = "activate" | "deactivate" | "set-sede" | "delete";

export const BULK_TITLES: Record<BulkAction, string> = {
  activate: "Departamentos activados",
  deactivate: "Departamentos desactivados",
  "set-sede": "Sede asignada",
  delete: "Departamentos eliminados",
};

/** Valor del filtro de sede al id del servidor: -1 es "sin sede" y `undefined` no filtra. */
export function sedeFilterId(selectedSedeId: string): number | undefined {
  if (selectedSedeId === "todas") return undefined;
  return selectedSedeId === "sin-sede" ? -1 : Number(selectedSedeId);
}

export function isFilteringList(search: string, chip: ChipKey, typeChip: TypeKey, selectedSedeId: string): boolean {
  return search !== "" || chip !== "todos" || typeChip !== "todos" || selectedSedeId !== "todas";
}

/** Selección de la página visible: ninguna, parte o toda. */
export function pageSelectionState(pageIds: readonly number[], selectedIds: ReadonlySet<number>): boolean | "mixed" {
  if (pageIds.length === 0) return false;
  const selectedCount = pageIds.filter((id) => selectedIds.has(id)).length;
  if (selectedCount === 0) return false;
  if (selectedCount === pageIds.length) return true;
  return "mixed";
}

/** Con la página entera marcada la desmarca; si no, la marca completa. */
export function togglePageSelection(prev: ReadonlySet<number>, pageIds: readonly number[]): Set<number> {
  const next = new Set(prev);
  const allSelected = pageIds.every((id) => next.has(id));
  if (allSelected) {
    pageIds.forEach((id) => next.delete(id));
  } else {
    pageIds.forEach((id) => next.add(id));
  }
  return next;
}

export function toggleSelectedId(prev: ReadonlySet<number>, id: number): Set<number> {
  const next = new Set(prev);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}
