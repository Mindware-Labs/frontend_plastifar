import { WizardStepper } from "../../../components/app/WizardStepper";
import { HCA_STEP_LABELS, type HcaStep } from "./hcaSteps";

const STEPS: HcaStep[] = [1, 2, 3, 4];

/** Encabezado del asistente: solo se vuelve a pasos ya visitados. */
export function HcaStepper({ step, onSelect }: { step: HcaStep; onSelect: (step: HcaStep) => void }) {
  return (
    <WizardStepper
      steps={STEPS.map((n) => ({ id: n, label: HCA_STEP_LABELS[n].title, hint: HCA_STEP_LABELS[n].hint, enabled: n <= step }))}
      current={step}
      onSelect={onSelect}
      className="max-w-5xl gap-1.5"
      fullText
    />
  );
}
