import { useEffect, useEffectEvent, useRef } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { prefersReducedMotion } from "../../../hooks/motion";

export const ticketTaskElementId = (taskId: number) => `ticket-task-${taskId}`;

const RING = "0 0 0 3px rgb(228 0 43 / 0.45)";
const NO_RING = "0 0 0 3px rgb(228 0 43 / 0)";

interface UseTaskFocusOptions {
  tasks: readonly { id: number }[];
  loading: boolean;
  refresh: () => void;
  showAll: () => void;
}

/** Con `?tarea=` en la dirección, lleva la vista hasta esa tarea y la resalta un momento. */
export function useTaskFocus({ tasks, loading, refresh, showAll }: UseTaskFocusOptions) {
  const [searchParams] = useSearchParams();
  const { key } = useLocation();
  const target = Number(searchParams.get("tarea")) || null;
  const done = useRef<string | null>(null);
  const retried = useRef<string | null>(null);

  const focus = useEffectEvent(() => {
    if (target === null || loading) return;
    const stamp = `${key}:${target}`;
    if (done.current === stamp) return;
    if (!tasks.some((task) => task.id === target)) {
      // Puede haberse creado fuera de esta vista: se relee una vez.
      if (retried.current !== stamp) {
        retried.current = stamp;
        refresh();
      }
      return;
    }
    done.current = stamp;
    showAll();
    setTimeout(() => {
      const element = document.getElementById(ticketTaskElementId(target));
      if (!element) return;
      const reduced = prefersReducedMotion();
      element.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
      element.animate(
        [{ boxShadow: NO_RING }, { boxShadow: RING, offset: 0.15 }, { boxShadow: RING, offset: 0.75 }, { boxShadow: NO_RING }],
        { duration: 2600, easing: "ease-out" },
      );
    }, 150);
  });

  useEffect(() => {
    focus();
  }, [target, key, loading, tasks]);
}
