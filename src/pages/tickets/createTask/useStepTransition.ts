import { useLayoutEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../../../hooks/motion";

// Misma curva larga que el resto de paneles: arranca rápido y se asienta con suavidad.
const STEP_EASING = "cubic-bezier(0.32, 0.72, 0, 1)";
const STEP_OUT_MS = 160;
const STEP_IN_MS = 420;
const STEP_SHIFT_PX = 28;

/** Pasos de un diálogo: el saliente se desvanece hacia un lado, el nuevo entra por el otro y la altura se anima sin saltos. */
export function useStepTransition<S extends number>(initialStep: S) {
  const [step, setStep] = useState<S>(initialStep);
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

    panel.getAnimations().forEach((a) => a.cancel());
    const toHeight = wrap.offsetHeight;

    wrap.style.overflow = "hidden";
    const release = () => {
      wrap.style.overflow = "";
      changingRef.current = false;
    };
    const heightAnim = wrap.animate([{ height: `${pending.fromHeight}px` }, { height: `${toHeight}px` }], {
      duration: STEP_IN_MS,
      easing: STEP_EASING,
    });
    heightAnim.onfinish = release;
    heightAnim.oncancel = release;
    panel.animate(
      [
        { opacity: 0, transform: `translateX(${pending.dir * STEP_SHIFT_PX}px)` },
        { opacity: 1, transform: "none" },
      ],
      { duration: STEP_IN_MS, easing: STEP_EASING },
    );
  }, [step]);

  /** Ignora el pedido mientras otro cambio de paso sigue en curso. */
  const goTo = (next: S) => {
    if (next === step || changingRef.current) return;
    const wrap = wrapRef.current;
    const panel = panelRef.current;
    if (!wrap || !panel || prefersReducedMotion()) {
      setStep(next);
      return;
    }
    changingRef.current = true;
    const dir: 1 | -1 = next > step ? 1 : -1;
    transitionRef.current = { fromHeight: wrap.offsetHeight, dir };
    const out = panel.animate(
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: `translateX(${-dir * STEP_SHIFT_PX}px)` },
      ],
      { duration: STEP_OUT_MS, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
    );
    out.onfinish = () => setStep(next);
  };

  return { step, goTo, wrapRef, panelRef };
}
