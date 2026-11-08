import { Plus, X } from "lucide-react";
import type { FieldErrors } from "react-hook-form";
import { appleLineTabMotionClass } from "../../../components/ui/AppleSlidePanel";
import { FormLineTabStrip, formLineTabIndexAttr } from "../../../components/ui/FormLineTabStrip";
import type { DiscrepancyLineValues } from "./discrepancySchema";

interface LineTabsProps {
  fieldIds: string[];
  lines: Partial<DiscrepancyLineValues>[] | undefined;
  lineErrors: (FieldErrors<DiscrepancyLineValues> | undefined)[] | undefined;
  activeIndex: number;
  isEntering: (id: string) => boolean;
  isExiting: (id: string) => boolean;
  onSelect: (index: number) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}

/** Pestañas de líneas con su balance (+/−), aviso de errores y acción de quitar. */
export function LineTabs({ fieldIds, lines, lineErrors, activeIndex, isEntering, isExiting, onSelect, onAdd, onRemove }: LineTabsProps) {
  return (
    <div className="animate-plf-tabs-in min-w-0 border-b border-zinc-200/80 pb-2">
      <FormLineTabStrip
        activeIndex={activeIndex}
        tabCount={fieldIds.length}
        trailing={
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-dashed border-zinc-300 bg-white/60 px-2.5 py-1.5 text-xs font-medium text-zinc-600 shadow-2xs transition-all hover:border-zinc-400 hover:bg-white hover:text-zinc-900"
            title="Agregar otra línea en discrepancia"
          >
            <Plus className="size-3.5 text-zinc-500" />
            <span>Agregar línea</span>
          </button>
        }
      >
        {fieldIds.map((id, idx) => {
          const type = lines?.[idx]?.discrepancyType ?? "faltante";
          const qty = Number(lines?.[idx]?.quantity) || 0;
          const isActive = idx === activeIndex;
          const tabExiting = isExiting(id);

          return (
            <button
              key={id}
              type="button"
              {...formLineTabIndexAttr(idx)}
              onClick={() => onSelect(idx)}
              aria-hidden={tabExiting || undefined}
              disabled={tabExiting}
              className={`group relative inline-flex shrink-0 cursor-pointer select-none items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-all duration-150 ${
                isActive
                  ? "border-zinc-200/90 bg-white font-semibold text-zinc-900 shadow-2xs ring-1 ring-zinc-950/5"
                  : "border-transparent bg-zinc-100/80 font-medium text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-800"
              } ${appleLineTabMotionClass(isEntering(id), tabExiting)}`}
            >
              <span
                className={`flex size-4.5 items-center justify-center rounded-md font-heading text-[10px] font-bold ${
                  isActive ? "bg-zinc-900 text-white" : "bg-zinc-200 text-zinc-600"
                }`}
              >
                {idx + 1}
              </span>

              <span>Línea #{idx + 1}</span>

              {qty > 0 && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold tabular-nums leading-none ${
                    type === "sobrante"
                      ? "border border-emerald-200/60 bg-emerald-50 text-emerald-700"
                      : "border border-amber-200/60 bg-amber-50 text-amber-700"
                  }`}
                >
                  {type === "sobrante" ? `+${qty}` : `-${qty}`}
                </span>
              )}

              {Boolean(lineErrors?.[idx]) && (
                <span className="size-1.5 animate-pulse rounded-full bg-brand-red" title="Tiene campos pendientes" />
              )}

              {fieldIds.length > 1 && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(idx);
                  }}
                  title={`Quitar línea #${idx + 1}`}
                  className="-mr-1 ml-0.5 cursor-pointer rounded p-0.5 text-faint opacity-60 transition-all hover:bg-rose-100 hover:text-brand-red group-hover:opacity-100"
                >
                  <X className="size-3" />
                </span>
              )}
            </button>
          );
        })}
      </FormLineTabStrip>
    </div>
  );
}
