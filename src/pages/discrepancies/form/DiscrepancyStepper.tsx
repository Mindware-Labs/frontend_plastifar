import { Check } from "lucide-react";
import { Fragment } from "react";
import type { DiscrepancyStep } from "./useDiscrepancyDraft";

interface StepperProps {
  step: DiscrepancyStep;
  /** Los pasos 2 y 3 se habilitan al elegir ticket; el 3, además, con alguna línea. */
  hasTicket: boolean;
  hasLines: boolean;
  onSelect: (step: DiscrepancyStep) => void;
}

/** Encabezado del asistente: tres pasos navegables con el anterior marcado como hecho. */
export function DiscrepancyStepper({ step, hasTicket, hasLines, onSelect }: StepperProps) {
  const steps: { n: DiscrepancyStep; title: string; caption: string; enabled: boolean }[] = [
    { n: 1, title: "Origen y despacho", caption: "Ticket y fecha", enabled: true },
    { n: 2, title: "Líneas y detalle", caption: "Productos y nota", enabled: hasTicket },
    { n: 3, title: "Puntos de seguridad", caption: "9 puntos de control", enabled: hasTicket && hasLines },
  ];

  return (
    <nav aria-label="Pasos del formulario" className="mx-auto w-full max-w-lg select-none">
      <ol className="flex w-full items-center justify-between">
        {steps.map((item, index) => (
          <Fragment key={item.n}>
            {index > 0 && (
              <li
                aria-hidden
                className={`mx-3 h-0.5 flex-1 rounded-full transition-colors ${
                  step > index ? "bg-emerald-600/40" : "bg-zinc-200"
                }`}
              />
            )}
            <li className="flex">
              <StepperButton
                n={item.n}
                current={step}
                title={item.title}
                caption={item.caption}
                disabled={!item.enabled}
                onSelect={() => {
                  if (item.enabled) onSelect(item.n);
                }}
              />
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

interface StepperButtonProps {
  n: DiscrepancyStep;
  current: DiscrepancyStep;
  title: string;
  caption: string;
  disabled: boolean;
  onSelect: () => void;
}

/** Un paso del encabezado, con anillo de foco visible para quien navega con teclado. */
function StepperButton({ n, current, title, caption, disabled, onSelect }: StepperButtonProps) {
  const isCurrent = current === n;
  const isDone = current > n;
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-current={isCurrent ? "step" : undefined}
      className="group flex cursor-pointer items-center gap-2 rounded-edge outline-none focus-visible:ring-2 focus-visible:ring-brand-red/25 focus-visible:ring-offset-2 disabled:cursor-not-allowed"
    >
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold transition-all ${
          isCurrent
            ? "bg-brand-red text-white shadow-2xs ring-2 ring-brand-red/20"
            : isDone
              ? "bg-emerald-600 text-white"
              : "bg-zinc-200 text-zinc-600 group-hover:bg-zinc-300"
        }`}
      >
        {isDone ? <Check className="h-3.5 w-3.5" aria-hidden /> : n}
      </span>
      <span className="flex flex-col text-left">
        <span
          className={`text-[12px] font-heading font-semibold transition-colors ${
            isCurrent ? "text-zinc-900" : isDone ? "text-zinc-700" : "text-faint"
          }`}
        >
          {title}
        </span>
        <span className="hidden text-[10px] text-faint sm:inline">{caption}</span>
      </span>
    </button>
  );
}
