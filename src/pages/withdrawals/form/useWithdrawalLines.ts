import { useEffect, useRef, useState } from "react";
import type { WithdrawalLineDraft } from "../WithdrawalLinesSpreadsheet";
import { emptyLine } from "./withdrawalLines";

/** Renglones del paso 2: alta, baja, edición y el renglón resaltado, que se lleva a la vista. */
export function useWithdrawalLines(initial: () => WithdrawalLineDraft[], step: number) {
  const [lines, setLines] = useState<WithdrawalLineDraft[]>(initial);
  const [highlightLineKey, setHighlightLineKey] = useState<number | null>(null);
  const lineRowRefs = useRef(new Map<number, HTMLTableRowElement>());

  function patchLine(key: number, patch: Partial<WithdrawalLineDraft>) {
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  }

  function addLine() {
    setLines((current) => [...current, emptyLine()]);
  }

  function removeLine(key: number) {
    setLines((current) => (current.length <= 1 ? current : current.filter((line) => line.key !== key)));
    setHighlightLineKey((curr) => (curr === key ? null : curr));
  }

  function rowRef(key: number, el: HTMLTableRowElement | null) {
    if (el) lineRowRefs.current.set(key, el);
    else lineRowRefs.current.delete(key);
  }

  useEffect(() => {
    if (step !== 2 || highlightLineKey === null) return;
    lineRowRefs.current.get(highlightLineKey)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [highlightLineKey, step, lines.length]);

  return { lines, setLines, highlightLineKey, setHighlightLineKey, patchLine, addLine, removeLine, rowRef };
}
