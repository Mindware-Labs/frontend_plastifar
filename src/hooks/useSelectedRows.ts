import { useMemo, useState } from "react";

/** Recuerda las filas vistas para que la selección conserve sus datos al cambiar de página; `rows` debe ser estable. */
export function useSelectedRows<T extends { id: number }>(rows: T[], selectedIds: ReadonlySet<number>) {
  const [cache, setCache] = useState<Map<number, T>>(() => new Map());
  const [cachedRows, setCachedRows] = useState<T[] | null>(null);
  if (rows !== cachedRows) {
    setCachedRows(rows);
    if (rows.length > 0) {
      setCache((prev) => {
        const next = new Map(prev);
        for (const row of rows) next.set(row.id, row);
        return next;
      });
    }
  }

  const selectedItems = useMemo(
    () => Array.from(selectedIds).map((id) => cache.get(id)).filter((item): item is T => item !== undefined),
    [selectedIds, cache],
  );

  return { cache, selectedItems };
}
