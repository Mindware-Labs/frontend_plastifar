import { Check } from "lucide-react";
import { Fragment, type ReactNode } from "react";

export interface WizardStep<N extends number> {
  id: N;
  label: string;
  hint: string;
  /** false: el paso aún no se puede elegir. */
  enabled?: boolean;
}

interface WizardStepperProps<N extends number> {
  steps: readonly WizardStep<N>[];
  current: N;
  /** Sin ella los pasos solo se muestran; con ella se eligen los habilitados. */
  onSelect?: (step: N) => void;
  /** Ancho máximo y separación del encabezado; cada formulario conserva los suyos. */
  className?: string;
  /**
   * Con pocos pasos caben los títulos también en el móvil: se ven siempre y la
   * pista desde `sm`. Por defecto título y pista aparecen desde `md`.
   */
  compactLabels?: boolean;
  /** Los textos largos pasan a otra línea en lugar de recortarse. */
  fullText?: boolean;
}

/** Pasos del asistente: el actual en rojo, los hechos en verde con su conector. */
export function WizardStepper<N extends number>({
  steps,
  current,
  onSelect,
  className = "max-w-2xl gap-1",
  compactLabels = false,
  fullText = false,
}: WizardStepperProps<N>) {
  const overflow = fullText ? "text-balance leading-snug" : "truncate";
  return (
    <ol className={`mx-auto flex w-full items-center select-none ${className}`} aria-label="Pasos del formulario">
      {steps.map((item, idx) => {
        const isCurrent = current === item.id;
        const isCompleted = current > item.id;
        const content: ReactNode = (
          <>
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                isCurrent
                  ? "bg-brand-red text-white shadow-2xs ring-2 ring-brand-red/20"
                  : isCompleted
                    ? "bg-emerald-600 text-white"
                    : onSelect
                      ? "bg-zinc-200 text-subtle group-hover:bg-zinc-300"
                      : "bg-zinc-200 text-faint"
              }`}
            >
              {isCompleted ? <Check aria-hidden className="size-3.5 stroke-[2.5]" /> : item.id}
            </span>
            <span className={`min-w-0 flex-col text-left ${compactLabels ? "flex" : "hidden md:flex"}`}>
              <span
                className={`${overflow} font-heading text-[12px] font-semibold transition-colors ${
                  isCurrent ? "text-ink" : isCompleted ? "text-zinc-700" : "text-faint"
                }`}
              >
                {item.label}
              </span>
              <span className={`${overflow} text-[10px] text-faint ${compactLabels ? "hidden sm:inline" : ""}`}>
                {item.hint}
              </span>
            </span>
          </>
        );
        return (
          <Fragment key={item.id}>
            <li className="flex min-w-0 items-center gap-2" aria-current={isCurrent ? "step" : undefined}>
              {onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(item.id)}
                  disabled={item.enabled === false}
                  className="group flex min-w-0 cursor-pointer items-center gap-2 rounded-edge outline-none focus-visible:ring-2 focus-visible:ring-brand-red/25 focus-visible:ring-offset-2 disabled:cursor-not-allowed"
                >
                  {content}
                </button>
              ) : (
                content
              )}
            </li>
            {idx < steps.length - 1 ? (
              <li
                aria-hidden
                className={`mx-0.5 h-0.5 min-w-[1.5rem] flex-1 rounded-full transition-colors ${
                  isCompleted ? "bg-emerald-600/40" : "bg-zinc-200"
                }`}
              />
            ) : null}
          </Fragment>
        );
      })}
    </ol>
  );
}
