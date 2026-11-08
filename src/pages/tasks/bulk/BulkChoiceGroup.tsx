import type { LucideIcon } from "lucide-react";

export interface BulkChoice<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
  /** Color del ícono cuando la opción está elegida. */
  activeColor: string;
}

interface BulkChoiceGroupProps<T extends string> {
  label: string;
  items: BulkChoice<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Columnas de la rejilla, p. ej. «grid-cols-2 sm:grid-cols-4». */
  gridClass: string;
}

/** Opciones excluyentes como botones de radio segmentados, con la elegida resaltada. */
export function BulkChoiceGroup<T extends string>({ label, items, value, onChange, gridClass }: BulkChoiceGroupProps<T>) {
  return (
    <div className="flex flex-col gap-1">
      <label className="font-heading text-[11.5px] font-semibold text-faint">
        {label} <span className="text-brand-red">*</span>
      </label>
      <div
        role="radiogroup"
        aria-label={label}
        className={`grid ${gridClass} gap-1 rounded-lg border border-zinc-200 bg-zinc-50/70 p-0.5`}
      >
        {items.map((item) => {
          const isSelected = value === item.value;
          const Icon = item.icon;
          return (
            <button
              key={item.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(item.value)}
              className={`inline-flex h-7 items-center justify-center gap-1.5 rounded-md px-2 text-[12px] transition-all cursor-pointer select-none ${
                isSelected
                  ? "border border-zinc-200 bg-white font-semibold text-zinc-900 shadow-2xs"
                  : "border border-transparent font-medium text-zinc-600 hover:text-zinc-900 hover:bg-white/50"
              }`}
            >
              <Icon className={`h-3 w-3 shrink-0 ${isSelected ? item.activeColor : "text-zinc-400"}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
