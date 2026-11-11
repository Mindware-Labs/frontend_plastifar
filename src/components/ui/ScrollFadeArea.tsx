import { ChevronDown } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

interface ScrollState {
  canScroll: boolean;
  top: boolean;
  bottom: boolean;
  thumbTop: number;
  thumbHeight: number;
}

const INITIAL: ScrollState = { canScroll: false, top: false, bottom: false, thumbTop: 0, thumbHeight: 0 };
const MIN_THUMB = 28;
const IDLE_MS = 900;

interface ScrollFadeAreaProps {
  children: ReactNode;
  /** Clases del contenedor externo (tamaño y posición en el layout). */
  className?: string;
  /** Clases del área que hace scroll (padding interno). */
  contentClassName?: string;
  /** Pista «Más abajo» mientras el usuario aún no ha empezado a desplazarse. */
  hint?: boolean;
  /** Distancia del indicador al borde derecho; negativa para sacarlo al margen y no tapar el contenido. */
  indicatorRight?: string;
}

/** Área con scroll sin barra nativa: degradados en los bordes, indicador fino que aparece al desplazar y pista inicial. */
export function ScrollFadeArea({ children, className = "", contentClassName = "",
  hint = true,
  indicatorRight = "0.25rem",
}: ScrollFadeAreaProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const idleTimer = useRef<number | undefined>(undefined);
  const [state, setState] = useState<ScrollState>(INITIAL);
  const [active, setActive] = useState(false);
  const [started, setStarted] = useState(false);

  const measure = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    const canScroll = scrollHeight > clientHeight + 1;
    const thumbHeight = canScroll ? Math.max(MIN_THUMB, (clientHeight * clientHeight) / scrollHeight) : 0;
    const range = scrollHeight - clientHeight;
    const thumbTop = canScroll && range > 0 ? (scrollTop / range) * (clientHeight - thumbHeight) : 0;
    const next: ScrollState = {
      canScroll,
      top: canScroll && scrollTop > 2,
      bottom: canScroll && scrollTop + clientHeight < scrollHeight - 2,
      thumbTop,
      thumbHeight,
    };
    setState((prev) =>
      prev.canScroll === next.canScroll &&
      prev.top === next.top &&
      prev.bottom === next.bottom &&
      Math.abs(prev.thumbTop - next.thumbTop) < 0.5 &&
      Math.abs(prev.thumbHeight - next.thumbHeight) < 0.5
        ? prev
        : next,
    );
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [measure]);

  useEffect(() => () => window.clearTimeout(idleTimer.current), []);

  function handleScroll() {
    measure();
    setStarted(true);
    setActive(true);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setActive(false), IDLE_MS);
  }

  const showHint = hint && state.bottom && !started;

  return (
    <div className={`group/scroll relative flex min-h-0 flex-col ${className}`}>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        style={
          {
            "--sf-top": state.top ? "22px" : "0px",
            "--sf-bottom": state.bottom ? "34px" : "0px",
          } as CSSProperties
        }
        className={`scroll-fade no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain ${contentClassName}`}
      >
        {children}
      </div>

      {state.canScroll && (
        <div
          aria-hidden
          className={`pointer-events-none absolute top-0 w-[3px] rounded-full bg-zinc-400/60 transition-opacity duration-300 group-hover/scroll:opacity-100 ${
            active ? "opacity-100" : "opacity-0"
          }`}
          style={{ right: indicatorRight, height: state.thumbHeight, transform: `translateY(${state.thumbTop}px)` }}
        />
      )}

      <button
        type="button"
        tabIndex={-1}
        aria-label="Desplazar hacia abajo"
        onClick={() => {
          const el = scrollRef.current;
          el?.scrollBy({ top: el.clientHeight * 0.7, behavior: "smooth" });
        }}
        className={`absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 cursor-pointer items-center gap-1 rounded-full border border-zinc-200 bg-white/95 py-1 pl-2.5 pr-2 text-[10.5px] font-semibold text-zinc-500 shadow-sm backdrop-blur transition-all duration-300 hover:text-ink ${
          showHint ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-1 opacity-0"
        }`}
      >
        Más abajo
        <ChevronDown className="size-3" />
      </button>
    </div>
  );
}
