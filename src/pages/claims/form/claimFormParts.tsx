import { Check } from "lucide-react";
import { Fragment } from "react";
import { CLAIM_STEP_LABELS, type ClaimStep } from "./claimSteps";

/** Una línea inicial (mismo criterio que HCA / discrepancias). */
export const CLAIM_TEXTAREA_LINE_MIN_PX = 42;
export const CLAIM_TEXTAREA_CLASS = "min-h-0 resize-none overflow-hidden text-[12.5px] py-2 leading-relaxed";

export function ClaimFormDivider({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 border-t border-zinc-100 pt-2 first:border-0 first:pt-0">
      <span className="select-none font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-zinc-400">{title}</span>
      <div className="h-px flex-1 bg-zinc-100" />
    </div>
  );
}

/** Misma altura y etiqueta que `TextField size="sm"`, solo lectura. */
export function StaticField({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  const display = value.trim() === "" || value === "—" ? "—" : value;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-heading text-[11.5px] font-semibold text-faint">{label}</span>
      <div
        className={`flex h-8 w-full items-center truncate rounded-edge border border-line-strong bg-canvas px-2.5 text-[12.5px] text-ink ${
          mono ? "font-mono tabular-nums" : ""
        }`}
        title={display}
      >
        {display}
      </div>
    </div>
  );
}

const STEPS: ClaimStep[] = [1, 2, 3, 4, 5];

/** Encabezado del asistente: solo se vuelve a pasos ya visitados. */
export function ClaimStepper({ step, onSelect }: { step: ClaimStep; onSelect: (step: ClaimStep) => void }) {
  return (
    <div className="flex w-full items-center justify-between max-w-4xl mx-auto select-none gap-0.5">
      {STEPS.map((n, idx) => (
        <Fragment key={n}>
          <button
            type="button"
            onClick={() => {
              if (n <= step) onSelect(n);
            }}
            disabled={n > step}
            className="flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed focus:outline-hidden group min-w-0"
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-all ${
                step === n
                  ? "bg-brand-red text-white shadow-2xs ring-2 ring-brand-red/20"
                  : step > n
                    ? "bg-emerald-600 text-white"
                    : "bg-zinc-200 text-zinc-600 group-hover:bg-zinc-300"
              }`}
            >
              {step > n ? <Check className="h-3.5 w-3.5" /> : n}
            </span>
            <div className="hidden min-w-0 flex-col text-left md:flex">
              <span
                className={`truncate font-heading text-[12px] font-semibold transition-colors ${
                  step === n ? "text-zinc-900" : step > n ? "text-zinc-700" : "text-zinc-400"
                }`}
              >
                {CLAIM_STEP_LABELS[n].title}
              </span>
              <span className="truncate text-[10px] text-zinc-400">{CLAIM_STEP_LABELS[n].hint}</span>
            </div>
          </button>
          {idx < STEPS.length - 1 && (
            <div className={`mx-0.5 h-0.5 flex-1 rounded-full transition-colors ${step > n ? "bg-emerald-600/40" : "bg-zinc-200"}`} />
          )}
        </Fragment>
      ))}
    </div>
  );
}
