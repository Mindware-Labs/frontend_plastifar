import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { CardSize } from "./labState";

const CONTROL =
  "h-8 w-full min-w-0 rounded-lg border border-zinc-200 bg-white px-2.5 text-[12.5px] text-ink outline-none transition-colors hover:border-zinc-300 focus:border-zinc-300 focus:ring-2 focus:ring-brand-red/20";

export function LabField({
  label,
  hint,
  className = "",
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="flex items-baseline justify-between gap-2 font-heading text-[10px] font-bold uppercase tracking-[0.06em] text-faint">
        {label}
        {hint && <span className="truncate font-sans text-[10.5px] font-medium normal-case tracking-normal text-zinc-400">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function LabInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={CONTROL} />;
}

export function LabNumber({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <input
      type="number"
      value={value}
      min={min}
      max={max}
      onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value) || 0)))}
      className={`${CONTROL} tabular-nums`}
    />
  );
}

export function LabSelect<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as T)} className={`${CONTROL} cursor-pointer pr-7`}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function LabSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg px-1.5 text-[12.5px] font-medium text-zinc-700 outline-none transition-colors hover:bg-white/70 focus-visible:ring-2 focus-visible:ring-brand-red/25"
    >
      <span
        aria-hidden
        className={`relative inline-flex h-4 w-7 shrink-0 rounded-full transition-colors duration-150 ${checked ? "bg-brand-red" : "bg-zinc-300"}`}
      >
        <span
          className={`absolute top-0.5 size-3 rounded-full bg-white shadow-2xs transition-transform duration-150 ${
            checked ? "translate-x-3.5" : "translate-x-0.5"
          }`}
        />
      </span>
      {label}
    </button>
  );
}

/** Envuelve una tarjeta sin estirarla y reporta su tamaño natural cada vez que cambia. */
export function MeasuredBox({
  id,
  onMeasure,
  children,
}: {
  id: string;
  onMeasure: (id: string, size: CardSize) => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const report = () => onMeasure(id, { width: element.offsetWidth, height: element.offsetHeight });
    report();
    const observer = new ResizeObserver(report);
    observer.observe(element);
    return () => observer.disconnect();
  }, [id, onMeasure]);

  return <div ref={ref}>{children}</div>;
}
