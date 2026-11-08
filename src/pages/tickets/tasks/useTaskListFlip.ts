import { useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "../../../hooks/motion";

const EASING = "cubic-bezier(0.32, 0.72, 0, 1)";

/** Al abrir o cerrar comentarios, las tarjetas se deslizan desde donde estaban (FLIP); devuelve el registro por id. */
export function useTaskListFlip(activeTaskId: number | null | undefined, tasks: unknown, filter: unknown) {
  const itemRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const prevPositions = useRef<Map<number, number>>(new Map());
  const prevActiveId = useRef<number | null | undefined>(activeTaskId);

  useLayoutEffect(() => {
    const wasActive = prevActiveId.current;

    if (!prefersReducedMotion() && wasActive !== activeTaskId) {
      itemRefs.current.forEach((el, id) => {
        if (!el) return;
        const oldTop = prevPositions.current.get(id);
        const newTop = el.getBoundingClientRect().top;

        if (oldTop !== undefined && oldTop !== newTop) {
          el.animate([{ transform: `translateY(${oldTop - newTop}px)` }, { transform: "none" }], {
            duration: 440,
            easing: EASING,
          });
        } else if (activeTaskId === null && wasActive !== null && id !== wasActive) {
          // Las tareas que vuelven a la vista al cerrar el panel entran con un fundido.
          el.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], {
            duration: 360,
            easing: EASING,
          });
        }
      });
    }

    const nextMap = new Map<number, number>();
    itemRefs.current.forEach((el, id) => {
      if (el) nextMap.set(id, el.getBoundingClientRect().top);
    });
    prevPositions.current = nextMap;
    prevActiveId.current = activeTaskId;
  }, [activeTaskId, tasks, filter]);

  return (id: number) => (el: HTMLDivElement | null) => {
    if (el) itemRefs.current.set(id, el);
    else itemRefs.current.delete(id);
  };
}
