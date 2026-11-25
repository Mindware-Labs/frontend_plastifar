import { X } from "lucide-react";
import type { KeyboardEvent } from "react";
import { Button } from "../../../components/ui/Button";
import { FormDivider } from "../../../components/ui/FormDivider";
import { NOTIFICATION_ITEM, SECURITY_ITEMS, type CheckChoice, type SecurityChecks } from "./securityChecklist";

const ARROW_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];

interface SecurityStepProps {
  checks: SecurityChecks;
  anyPositive: boolean;
  onToggle: (itemNumber: number, choice: "Positivo" | "Negativo") => void;
  onMarkAllNegative: () => void;
}

/** Paso 3: los 9 puntos de seguridad de PF-FOR-291, cada uno con elección única Positivo/Negativo. */
export function SecurityStep({ checks, anyPositive, onToggle, onMarkAllNegative }: SecurityStepProps) {
  return (
    <div className="flex flex-col gap-3.5 animate-plf-fade">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FormDivider title="Puntos de seguridad a evaluar (PF-FOR-291)" />
        <div className="flex items-center gap-2 shrink-0">
          <Button type="button" variant="secondary" size="sm" onClick={onMarkAllNegative}>
            Marcar todos como Negativo
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-white shadow-2xs">
        <table className="w-full text-left border-collapse max-sm:block">
          <thead className="max-sm:hidden">
            <tr className="border-b border-line bg-zinc-50/90 text-[11px] font-heading font-bold uppercase tracking-wider text-faint select-none">
              <th className="py-2.5 pl-3 pr-2 w-10 text-center whitespace-nowrap">#</th>
              <th className="py-2.5 px-3 whitespace-nowrap">Puntos de seguridad a evaluar</th>
              <th className="py-2.5 px-2 w-28 text-center whitespace-nowrap">
                <span className="block text-[9px] text-faint font-normal lowercase tracking-normal">marcar X</span>
                <span className="text-brand-red">Positivo</span>
              </th>
              <th className="py-2.5 px-2 w-28 text-center whitespace-nowrap">
                <span className="block text-[9px] text-faint font-normal lowercase tracking-normal">marcar X</span>
                <span>Negativo</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft text-[12.5px] max-sm:block">
            {SECURITY_ITEMS.map((item) => (
              <SecurityCheckRow
                key={item.itemNumber}
                itemNumber={item.itemNumber}
                text={item.text}
                value={checks[item.itemNumber] || ""}
                anyPositive={anyPositive}
                onToggle={onToggle}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface SecurityCheckRowProps {
  itemNumber: number;
  text: string;
  value: CheckChoice;
  anyPositive: boolean;
  onToggle: SecurityStepProps["onToggle"];
}

function SecurityCheckRow({ itemNumber, text, value, anyPositive, onToggle }: SecurityCheckRowProps) {
  const isNotification = itemNumber === NOTIFICATION_ITEM;
  const disabled = isNotification && !anyPositive;

  return (
    <tr
      className={`transition-colors max-sm:flex max-sm:flex-wrap max-sm:items-start max-sm:px-3 max-sm:py-3 ${
        value === "Positivo" && !isNotification ? "bg-rose-50/50 hover:bg-rose-50/80" : "hover:bg-zinc-50/70"
      } ${disabled ? "opacity-45" : ""}`}
    >
      <td
        id={`security-num-${itemNumber}`}
        aria-label={`Punto ${itemNumber}`}
        className="py-2.5 pl-3 pr-2 text-center font-mono text-[11px] font-semibold text-faint max-sm:w-8 max-sm:shrink-0 max-sm:p-0 max-sm:pt-0.5 max-sm:text-left"
      >
        {itemNumber}
      </td>
      <td className="py-2.5 px-3 leading-relaxed text-ink max-sm:min-w-0 max-sm:flex-1 max-sm:p-0">
        <p id={`security-item-${itemNumber}`}>{text}</p>
        {disabled && (
          <span className="mt-0.5 inline-block text-[11px] text-faint italic">
            (Aplica únicamente cuando al menos un punto del 1 al 8 es Positivo)
          </span>
        )}
      </td>
      {/* Grupo de radio: Positivo y Negativo comparten foco y se recorren con flechas, como un radio nativo. */}
      <td colSpan={2} className="py-2 px-2 max-sm:basis-full max-sm:p-0 max-sm:pl-8 max-sm:pt-2.5">
        <div
          role="radiogroup"
          aria-labelledby={`security-num-${itemNumber} security-item-${itemNumber}`}
          aria-disabled={disabled || undefined}
          className="grid grid-cols-2"
        >
          {(["Positivo", "Negativo"] as const).map((choice) => (
            <CheckChoiceButton
              key={choice}
              choice={choice}
              value={value}
              disabled={disabled}
              onToggle={(next) => onToggle(itemNumber, next)}
            />
          ))}
        </div>
      </td>
    </tr>
  );
}

interface CheckChoiceButtonProps {
  choice: "Positivo" | "Negativo";
  value: CheckChoice;
  disabled: boolean;
  onToggle: (choice: "Positivo" | "Negativo") => void;
}

function CheckChoiceButton({ choice, value, disabled, onToggle }: CheckChoiceButtonProps) {
  const checked = value === choice;
  const other = choice === "Positivo" ? "Negativo" : "Positivo";
  const focusable = checked || (value === "" && choice === "Positivo");

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!ARROW_KEYS.includes(event.key)) return;
    event.preventDefault();
    if (value !== other) onToggle(other);
    event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-choice="${other}"]`)?.focus();
  };

  const boxClass = checked
    ? choice === "Positivo"
      ? "border-brand-red bg-brand-red text-white"
      : "border-zinc-900 bg-zinc-900 text-white"
    : choice === "Positivo"
      ? "border-zinc-300 bg-white text-transparent group-hover/radio:border-brand-red/60 group-hover/radio:text-brand-red/40"
      : "border-zinc-300 bg-white text-transparent group-hover/radio:border-zinc-500 group-hover/radio:text-faint";

  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      data-choice={choice}
      disabled={disabled}
      tabIndex={focusable ? 0 : -1}
      onClick={() => onToggle(choice)}
      onKeyDown={handleKeyDown}
      className="group/radio mx-auto inline-flex cursor-pointer select-none items-center gap-1.5 rounded-edge px-1 py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-brand-red/25 disabled:cursor-not-allowed disabled:opacity-35"
    >
      <span aria-hidden className={`flex size-7 items-center justify-center rounded-lg border-2 transition-all ${boxClass}`}>
        <X className="size-3.5 stroke-[3]" />
      </span>
      <span className={`text-[11px] font-medium ${checked ? "text-ink" : "text-subtle"}`}>{choice}</span>
    </button>
  );
}
