import type { CountChipItem } from "./clientDetailModel";

const GROUP_CLASS = "inline-flex h-8 items-center gap-0.5 rounded-edge border border-line bg-canvas p-0.5";

interface ClientCountChipsProps<K extends string> {
  ariaLabel: string;
  items: CountChipItem<K>[];
  value: K;
  onChange: (key: K) => void;
}

/** Filtro segmentado con el conteo de cada opción, de las listas de la ficha del cliente. */
export function ClientCountChips<K extends string>({ ariaLabel, items, value, onChange }: ClientCountChipsProps<K>) {
  return (
    <div role="group" aria-label={ariaLabel} className={GROUP_CLASS}>
      {items.map(({ key, label, count }) => {
        const isActive = value === key;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            aria-pressed={isActive}
            className={`inline-flex h-7 items-center gap-1.5 rounded-edge border px-2.5 text-[12.5px] transition-colors duration-150 outline-none select-none cursor-pointer focus-visible:ring-2 focus-visible:ring-brand-red/25 ${
              isActive
                ? "border-line bg-white font-semibold text-ink shadow-2xs"
                : "border-transparent font-medium text-subtle hover:bg-white/60 hover:text-ink"
            }`}
          >
            <span>{label}</span>
            <span
              className={`font-heading text-[10px] font-bold leading-none tabular-nums transition-colors ${
                isActive ? "text-ink" : "text-faint"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Hueco del filtro mientras llegan los conteos. */
export function ClientCountChipsSkeleton({ count }: { count: number }) {
  return (
    <div className={GROUP_CLASS}>
      {Array.from({ length: count }, (_, index) => (
        <span key={index} aria-hidden className="h-7 w-[88px] animate-pulse rounded-edge bg-line" />
      ))}
    </div>
  );
}
