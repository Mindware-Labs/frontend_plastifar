import type { StatusTransitionOption } from "./ticketTransitions";
import { STEP1_FIELD_ID } from "./updateStatusFlow";

interface StatusChoiceStepProps {
  options: StatusTransitionOption[];
  selected: string;
  onSelect: (target: string) => void;
  /** Doble clic: elige y avanza al paso 2 de una vez. */
  onSelectAndContinue: (target: string) => void;
}

/** Paso 1: qué hacer con el ticket, como grupo de opciones excluyentes. */
export function StatusChoiceStep({ options, selected, onSelect, onSelectAndContinue }: StatusChoiceStepProps) {
  return (
    <div className="space-y-3">
      <div id={STEP1_FIELD_ID} role="radiogroup" aria-label="Nueva situación" className="space-y-1.5" tabIndex={-1}>
        {options.map((option) => {
          const isSelected = selected === option.target;
          const OptionIcon = option.icon;
          return (
            <button
              key={option.target}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(option.target)}
              onDoubleClick={(e) => {
                e.preventDefault();
                onSelectAndContinue(option.target);
              }}
              className={`flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left outline-none cursor-pointer transition-all duration-200 ease-out active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-brand-red/20 ${
                isSelected
                  ? "border-brand-red bg-brand-red/[0.04] shadow-2xs"
                  : "border-zinc-200/80 hover:border-zinc-300 hover:bg-zinc-50"
              }`}
            >
              <OptionIcon
                aria-hidden
                className={`mt-0.5 h-3.5 w-3.5 shrink-0 transition-colors duration-200 ${
                  option.danger || isSelected ? "text-brand-red" : "text-zinc-500"
                }`}
              />
              <span>
                <span className="block text-[12.5px] font-semibold text-zinc-900">{option.label}</span>
                <span className="block text-[11px] text-zinc-500 leading-tight mt-0.5">{option.description}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
