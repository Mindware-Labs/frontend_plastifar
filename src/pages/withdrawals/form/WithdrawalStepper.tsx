import { WizardStepper } from "../../../components/app/WizardStepper";
import { WITHDRAWAL_STEPS } from "./withdrawalOptions";

/** Pasos del asistente: solo se muestran, se avanza con el pie. */
export function WithdrawalStepper({ step }: { step: number }) {
  return <WizardStepper<number> steps={WITHDRAWAL_STEPS} current={step} />;
}
