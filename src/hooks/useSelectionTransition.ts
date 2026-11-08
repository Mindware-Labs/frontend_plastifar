import { useEffect, useState } from "react";

const SELECTION_EXIT_MS = 180;
const TABS_EXIT_MS = 160;

/**
 * Relevo animado entre los filtros de una lista y su barra de selección, que ocupan el mismo hueco.
 * Mientras la barra sale conserva el conteo que tenía para no mostrar «0».
 */
export function useSelectionTransition(isSelecting: boolean, count: number, pageState: boolean | "mixed") {
  const [prevSelecting, setPrevSelecting] = useState(isSelecting);
  const [selectionExiting, setSelectionExiting] = useState(false);
  const [tabsExiting, setTabsExiting] = useState(false);
  const [hasExitedOnce, setHasExitedOnce] = useState(false);
  const [preserved, setPreserved] = useState({ count, pageState });

  if (isSelecting && (preserved.count !== count || preserved.pageState !== pageState)) {
    setPreserved({ count, pageState });
  }

  if (prevSelecting !== isSelecting) {
    setPrevSelecting(isSelecting);
    if (isSelecting) {
      setSelectionExiting(false);
      setTabsExiting(true);
    } else {
      setSelectionExiting(true);
      setTabsExiting(false);
      setHasExitedOnce(true);
    }
  }

  useEffect(() => {
    if (!selectionExiting) return;
    const timer = setTimeout(() => setSelectionExiting(false), SELECTION_EXIT_MS);
    return () => clearTimeout(timer);
  }, [selectionExiting]);

  useEffect(() => {
    if (!tabsExiting) return;
    const timer = setTimeout(() => setTabsExiting(false), TABS_EXIT_MS);
    return () => clearTimeout(timer);
  }, [tabsExiting]);

  return {
    showSelection: isSelecting || selectionExiting,
    showTabs: !isSelecting || tabsExiting,
    selectionExiting,
    tabsExiting,
    hasExitedOnce,
    shownCount: isSelecting ? count : preserved.count,
    shownPageState: isSelecting ? pageState : preserved.pageState,
  };
}
