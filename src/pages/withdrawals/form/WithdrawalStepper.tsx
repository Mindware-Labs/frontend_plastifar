import { Check } from "lucide-react";
import { Fragment } from "react";
import { WITHDRAWAL_STEPS } from "./withdrawalOptions";

/** Pasos del asistente: el actual en rojo, los hechos en verde con su conector. */
export function WithdrawalStepper({ step }: { step: number }) {
  return (
    <ol className="mx-auto flex w-full max-w-2xl items-center select-none gap-1" aria-label="Pasos del formulario">
      {WITHDRAWAL_STEPS.map((item, idx) => {
        const isCurrent = step === item.id;
        const isCompleted = step > item.id;
        return (
          <Fragment key={item.id}>
            <li className="flex min-w-0 items-center gap-2" aria-current={isCurrent ? "step" : undefined}>
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                  isCurrent
                    ? "bg-brand-red text-white shadow-2xs ring-2 ring-brand-red/20"
                    : isCompleted
                      ? "bg-emerald-600 text-white"
                      : "bg-zinc-200 text-zinc-500"
                }`}
              >
                {isCompleted ? <Check className="size-3.5 stroke-[2.5]" /> : item.id}
              </span>
              <div className="hidden min-w-0 flex-col text-left md:flex">
                <span
                  className={`truncate font-heading text-[12px] font-semibold ${
                    isCurrent ? "text-zinc-900" : isCompleted ? "text-zinc-700" : "text-faint"
                  }`}
                >
                  {item.label}
                </span>
                <span className="truncate text-[10px] text-faint">{item.hint}</span>
              </div>
            </li>
            {idx < WITHDRAWAL_STEPS.length - 1 ? (
              <li
                aria-hidden
                className={`mx-0.5 h-0.5 min-w-[1.5rem] flex-1 rounded-full transition-colors ${
                  step > item.id ? "bg-emerald-600/40" : "bg-zinc-200"
                }`}
              />
            ) : null}
          </Fragment>
        );
      })}
    </ol>
  );
}
