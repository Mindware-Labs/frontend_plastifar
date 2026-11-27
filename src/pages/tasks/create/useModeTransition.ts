import { useLayoutEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../../../hooks/motion";
import type { NewTaskMode } from "./newTaskModel";

// Misma curva larga que el resto de paneles: arranca rápido y se asienta con suavidad.
const EASING = "cubic-bezier(0.32, 0.72, 0, 1)";
const OUT_MS = 160;
const IN_MS = 420;
const SHIFT_PX = 28;

/** Cambio de modo: lo saliente se desvanece hacia un lado, lo nuevo entra por el otro y la altura acompaña. */
export function useModeTransition(mode: NewTaskMode, commit: (next: NewTaskMode) => void) {
  /** El modo pedido; la pastilla del selector se mueve a él sin esperar la salida. */
  const [target, setTarget] = useState(mode);
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const transitionRef = useRef<{ fromHeight: number; dir: 1 | -1 } | null>(null);
  const changingRef = useRef(false);

  useLayoutEffect(() => {
    const pending = transitionRef.current;
    const wrap = wrapRef.current;
    const panel = panelRef.current;
    if (!pending || !wrap || !panel) return;
    transitionRef.current = null;

    panel.getAnimations().forEach((animation) => animation.cancel());
    const toHeight = wrap.offsetHeight;

    wrap.style.overflow = "hidden";
    const release = () => {
      wrap.style.overflow = "";
      changingRef.current = false;
    };
    const height = wrap.animate([{ height: `${pending.fromHeight}px` }, { height: `${toHeight}px` }], {
      duration: IN_MS,
      easing: EASING,
    });
    height.onfinish = release;
    height.oncancel = release;
    panel.animate(
      [
        { opacity: 0, transform: `translateX(${pending.dir * SHIFT_PX}px)` },
        { opacity: 1, transform: "none" },
      ],
      { duration: IN_MS, easing: EASING },
    );
  }, [mode]);

  /** Ignora el pedido mientras otro cambio sigue en curso. */
  const goTo = (next: NewTaskMode) => {
    if (next === mode || changingRef.current) return;
    setTarget(next);
    const wrap = wrapRef.current;
    const panel = panelRef.current;
    if (!wrap || !panel || prefersReducedMotion()) {
      commit(next);
      return;
    }
    changingRef.current = true;
    const dir: 1 | -1 = next === "cero" ? 1 : -1;
    transitionRef.current = { fromHeight: wrap.offsetHeight, dir };
    const out = panel.animate(
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: `translateX(${-dir * SHIFT_PX}px)` },
      ],
      { duration: OUT_MS, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
    );
    out.onfinish = () => commit(next);
  };

  return { target, goTo, wrapRef, panelRef };
}
