import { useState, type RefObject } from "react";

/** Página visible mientras se desplaza el visor y salto suave a otra página. */
export function usePdfPageTracker(scrollRef: RefObject<HTMLDivElement | null>) {
  const [page, setPage] = useState(1);

  // La página visible es la última cuyo borde superior ya pasó por el del visor.
  function trackPage() {
    const element = scrollRef.current;
    if (!element) return;

    const limit = element.getBoundingClientRect().top + 80;
    const pages = Array.from(element.querySelectorAll<HTMLElement>("[data-page]"));
    const visible = pages.findLast((item) => item.getBoundingClientRect().top <= limit);
    setPage(Number(visible?.dataset.page ?? 1));
  }

  function goToPage(target: number) {
    scrollRef.current?.querySelector(`[data-page="${target}"]`)?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  return { page, trackPage, goToPage };
}
