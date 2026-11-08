import { useEffect, useRef, useState, type RefObject } from "react";
import { cycleIndex } from "./pdfViewerModel";
import { findRanges, revealRange } from "./pdfSearch";

const MATCH_HIGHLIGHT = "pdf-match";
const ACTIVE_HIGHLIGHT = "pdf-match-active";

/** Sin la API de resaltado no hay forma de marcar el hallazgo: el buscador no se ofrece. */
export const canHighlight = typeof CSS !== "undefined" && "highlights" in CSS;

/** Búsqueda sobre las capas de texto: resalta todas las coincidencias, la activa y la lleva a la vista. */
export function usePdfSearch(scrollRef: RefObject<HTMLDivElement | null>) {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<{ ranges: Range[]; index: number }>({ ranges: [], index: 0 });
  const [textVersion, setTextVersion] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    // Las capas de texto llegan página por página: se espera a que la tanda se asiente.
    let timer = 0;
    const observer = new MutationObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setTextVersion((current) => current + 1), 120);
    });

    observer.observe(element, { childList: true, subtree: true });
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [scrollRef]);

  useEffect(() => {
    if (!canHighlight) return;
    const element = scrollRef.current;
    const ranges = element ? findRanges(element, query) : [];

    CSS.highlights.set(MATCH_HIGHLIGHT, new Highlight(...ranges));
    // oxlint-disable-next-line react/set-state-in-effect
    setMatches({ ranges, index: 0 });

    return () => {
      CSS.highlights.delete(MATCH_HIGHLIGHT);
    };
  }, [scrollRef, query, textVersion]);

  useEffect(() => {
    if (!canHighlight) return;
    const active = matches.ranges[matches.index];

    if (!active) {
      CSS.highlights.delete(ACTIVE_HIGHLIGHT);
      return;
    }

    CSS.highlights.set(ACTIVE_HIGHLIGHT, new Highlight(active));
    if (scrollRef.current) revealRange(active, scrollRef.current);

    return () => {
      CSS.highlights.delete(ACTIVE_HIGHLIGHT);
    };
  }, [scrollRef, matches]);

  // El atajo de siempre abre nuestro buscador, no el del navegador, que no ve el lienzo.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "f") return;
      event.preventDefault();
      searchRef.current?.select();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  /** Salta a la coincidencia siguiente (1) o anterior (-1). */
  function step(direction: number) {
    setMatches((previous) => {
      const total = previous.ranges.length;
      if (total === 0) return previous;
      return { ...previous, index: cycleIndex(previous.index, direction, total) };
    });
  }

  return { query, setQuery, matchIndex: matches.index, matchTotal: matches.ranges.length, step, searchRef };
}
