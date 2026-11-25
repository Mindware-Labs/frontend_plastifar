import { WizardStepper } from "../../../components/app/WizardStepper";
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
    <WizardStepper
      steps={STEPS.map((n) => ({ id: n, label: CLAIM_STEP_LABELS[n].title, hint: CLAIM_STEP_LABELS[n].hint, enabled: n <= step }))}
      current={step}
      onSelect={onSelect}
      className="max-w-4xl gap-0.5"
    />
  );
}
