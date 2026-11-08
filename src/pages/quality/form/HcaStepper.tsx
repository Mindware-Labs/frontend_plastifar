import { Check } from "lucide-react";
import { Fragment } from "react";
import { HCA_STEP_LABELS, type HcaStep } from "./hcaSteps";

const STEPS: HcaStep[] = [1, 2, 3, 4];

/** Encabezado del asistente: solo se vuelve a pasos ya visitados. */
export function HcaStepper({ step, onSelect }: { step: HcaStep; onSelect: (step: HcaStep) => void }) {
  return (
    <div className="flex w-full items-center justify-between max-w-2xl mx-auto select-none gap-1">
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
            <div className="flex flex-col text-left min-w-0 hidden md:flex">
              <span
                className={`text-[12px] font-heading font-semibold truncate transition-colors ${
                  step === n ? "text-zinc-900" : step > n ? "text-zinc-700" : "text-faint"
                }`}
              >
                {HCA_STEP_LABELS[n].title}
              </span>
              <span className="text-[10px] text-faint truncate">{HCA_STEP_LABELS[n].hint}</span>
            </div>
          </button>
          {idx < STEPS.length - 1 && (
            <div className={`h-0.5 flex-1 mx-1 rounded-full transition-colors ${step > n ? "bg-emerald-600/40" : "bg-zinc-200"}`} />
          )}
        </Fragment>
      ))}
    </div>
  );
}
