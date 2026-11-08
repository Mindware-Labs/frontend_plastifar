import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../../../hooks/motion";

export type RowPhase = "idle" | "from" | "hold" | "in" | "arm" | "out";

/** Deben coincidir con plf-apple-row-in / plf-apple-row-out en index.css. */
const ROW_ENTER_MS = 480;
const ROW_EXIT_MS = 320;
const BUMP_MS = 320;

function addAll(current: Set<number>, keys: number[]): Set<number> {
  const next = new Set(current);
  for (const key of keys) next.add(key);
  return next;
}

function without(current: Set<number>, key: number): Set<number> {
  if (!current.has(key)) return current;
  const next = new Set(current);
  next.delete(key);
  return next;
}

interface UseRowMotionOptions {
  lines: readonly { key: number }[];
  onRemoveLine: (key: number) => void;
  rowRef?: (key: number, el: HTMLTableRowElement | null) => void;
}

/** Fases de entrada y salida de cada renglón: el nuevo se despliega y se lleva a la vista; el quitado se pliega antes de borrarse. */
export function useRowMotion({ lines, onRemoveLine, rowRef }: UseRowMotionOptions) {
  const [prevLineKeys, setPrevLineKeys] = useState<number[]>(() => lines.map((line) => line.key));
  const [enterKeys, setEnterKeys] = useState<Set<number>>(() => new Set());
  const [enterArmed, setEnterArmed] = useState<Set<number>>(() => new Set());
  const [openKeys, setOpenKeys] = useState<Set<number>>(() => new Set());
  const [exitKeys, setExitKeys] = useState<Set<number>>(() => new Set());
  const [exitArmed, setExitArmed] = useState<Set<number>>(() => new Set());
  const [indexByKey, setIndexByKey] = useState<Map<number, number>>(
    () => new Map(lines.map((line, index) => [line.key, index])),
  );
  const [bumpedKeys, setBumpedKeys] = useState<Set<number>>(() => new Set());
  const rowEls = useRef(new Map<number, HTMLTableRowElement>());
  const exitTimers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const enterTimers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const scrolledEnter = useRef(new Set<number>());

  // Al cambiar los renglones: el único agregado entra animado y los que cambiaron de número parpadean.
  const lineKeys = lines.map((line) => line.key);
  if (lineKeys.join(",") !== prevLineKeys.join(",")) {
    const prev = new Set(prevLineKeys);
    const added = lineKeys.filter((key) => !prev.has(key));
    const moved = new Set<number>();
    lines.forEach((line, index) => {
      const previousIndex = indexByKey.get(line.key);
      if (previousIndex !== undefined && previousIndex !== index) moved.add(line.key);
    });
    setPrevLineKeys(lineKeys);
    setIndexByKey(new Map(lines.map((line, index) => [line.key, index])));
    if (moved.size > 0) setBumpedKeys(moved);
    setEnterKeys((current) => {
      const next = new Set(current);
      let changed = false;
      if (added.length === 1 && !next.has(added[0]) && !prefersReducedMotion()) {
        next.add(added[0]);
        changed = true;
      }
      for (const key of current) {
        if (!lineKeys.includes(key)) {
          next.delete(key);
          changed = true;
        }
      }
      return changed ? next : current;
    });
  }

  useLayoutEffect(() => {
    const pending = [...enterKeys].filter((key) => !enterArmed.has(key) && !exitKeys.has(key));
    if (pending.length === 0) return;
    const frame = requestAnimationFrame(() => setEnterArmed((current) => addAll(current, pending)));
    return () => cancelAnimationFrame(frame);
  }, [enterKeys, enterArmed, exitKeys]);

  useLayoutEffect(() => {
    const pending = [...enterKeys].filter((key) => enterArmed.has(key) && !openKeys.has(key) && !exitKeys.has(key));
    if (pending.length === 0) return;
    const frame = requestAnimationFrame(() => setOpenKeys((current) => addAll(current, pending)));
    return () => cancelAnimationFrame(frame);
  }, [enterKeys, enterArmed, openKeys, exitKeys]);

  useEffect(() => {
    for (const key of openKeys) {
      if (!enterKeys.has(key) || enterTimers.current.has(key)) continue;
      const timer = setTimeout(() => {
        enterTimers.current.delete(key);
        setEnterKeys((current) => without(current, key));
        setOpenKeys((current) => without(current, key));
        setEnterArmed((current) => without(current, key));
        rowEls.current.get(key)?.scrollIntoView({ block: "nearest", behavior: "auto" });
      }, ROW_ENTER_MS);
      enterTimers.current.set(key, timer);
    }
  }, [openKeys, enterKeys]);

  useEffect(() => {
    if (bumpedKeys.size === 0) return;
    const timer = setTimeout(() => setBumpedKeys(new Set()), BUMP_MS);
    return () => clearTimeout(timer);
  }, [bumpedKeys]);

  useEffect(() => {
    for (const key of openKeys) {
      if (!enterKeys.has(key) || scrolledEnter.current.has(key)) continue;
      scrolledEnter.current.add(key);
      rowEls.current.get(key)?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  }, [openKeys, enterKeys]);

  const removeLine = useEffectEvent((key: number) => onRemoveLine(key));
  // Al desmontar, lo que estaba saliendo se borra ya para no perder la baja.
  const flushExiting = useEffectEvent(() => {
    for (const key of exitKeys) onRemoveLine(key);
  });

  useEffect(() => {
    const enterTimerMap = enterTimers.current;
    const exitTimerMap = exitTimers.current;
    return () => {
      for (const timer of enterTimerMap.values()) clearTimeout(timer);
      enterTimerMap.clear();
      for (const timer of exitTimerMap.values()) clearTimeout(timer);
      exitTimerMap.clear();
      flushExiting();
    };
  }, []);

  useLayoutEffect(() => {
    const pending = [...exitKeys].filter((key) => !exitArmed.has(key));
    if (pending.length === 0) return;
    const frame = requestAnimationFrame(() => setExitArmed((current) => addAll(current, pending)));
    return () => cancelAnimationFrame(frame);
  }, [exitKeys, exitArmed]);

  useEffect(() => {
    for (const key of exitArmed) {
      if (exitTimers.current.has(key)) continue;
      const timer = setTimeout(() => {
        exitTimers.current.delete(key);
        removeLine(key);
        setExitKeys((current) => without(current, key));
        setExitArmed((current) => without(current, key));
      }, ROW_EXIT_MS);
      exitTimers.current.set(key, timer);
    }
  }, [exitArmed]);

  /** Quita con animación; nunca deja la planilla sin renglones. */
  function requestRemove(key: number) {
    if (exitKeys.has(key) || exitArmed.has(key)) return;
    const survivors = lines.filter((line) => line.key !== key && !exitKeys.has(line.key)).length;
    if (survivors < 1) return;
    if (prefersReducedMotion()) {
      onRemoveLine(key);
      return;
    }
    setExitKeys((current) => new Set(current).add(key));
  }

  function phaseFor(key: number): RowPhase {
    if (exitKeys.has(key)) return exitArmed.has(key) ? "out" : "arm";
    if (!enterKeys.has(key)) return "idle";
    if (!enterArmed.has(key)) return "from";
    return openKeys.has(key) ? "in" : "hold";
  }

  return {
    phaseFor,
    bumpedKeys,
    requestRemove,
    liveCount: lines.filter((line) => !exitKeys.has(line.key)).length,
    registerRow: (key: number) => (el: HTMLTableRowElement | null) => {
      if (el) rowEls.current.set(key, el);
      else rowEls.current.delete(key);
      rowRef?.(key, el);
    },
  };
}
