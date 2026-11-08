import { useLayoutEffect, useRef } from "react";
import { animateCardGridPageTurn, consumePageDirection } from "../../../hooks/motion";

/** Anima el paso de página de la cuadrícula cuando cambian las tarjetas visibles; devuelve la ref de la cuadrícula. */
export function useCardGridPageTurn(rowIds: number[]) {
  const gridRef = useRef<HTMLDivElement>(null);
  const prevIdsRef = useRef<string | null>(null);
  const idsKey = rowIds.join(",");
  const rowCount = rowIds.length;

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || rowCount === 0) return;

    const prev = prevIdsRef.current;
    prevIdsRef.current = idsKey;

    // En el primer montaje actúa plf-results-in; si los IDs son los mismos (ej. marcar selección), no reanimamos.
    if (prev === null || prev === idsKey) return;

    animateCardGridPageTurn(grid, consumePageDirection(), 3);
  }, [idsKey, rowCount]);

  return gridRef;
}
