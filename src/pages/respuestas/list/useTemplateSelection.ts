import { useState } from "react";

/** Selección múltiple de plantillas y su estado sobre la página visible. */
export function useTemplateSelection(rows: { id: number }[]) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const allPageSelected = rows.length > 0 && rows.every((item) => selectedIds.includes(item.id));
  const somePageSelected = rows.some((item) => selectedIds.includes(item.id));
  const pageState: boolean | "mixed" = allPageSelected ? true : somePageSelected ? "mixed" : false;

  function toggleSelection(id: number) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  }

  function toggleAllOnPage() {
    setSelectedIds((prev) => {
      if (allPageSelected) return prev.filter((id) => !rows.some((item) => item.id === id));
      const ids = new Set(prev);
      for (const item of rows) ids.add(item.id);
      return [...ids];
    });
  }

  return { selectedIds, setSelectedIds, pageState, toggleSelection, toggleAllOnPage };
}
