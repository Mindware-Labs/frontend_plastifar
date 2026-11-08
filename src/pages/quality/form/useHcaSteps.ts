import { useMemo, useState } from "react";
import type { UseFormTrigger } from "react-hook-form";
import { useReceipts } from "../../../context/useReceipts";
import { focusFormFieldByName, getHcaStepMissing, type HcaStepValues } from "../../../lib/enterpriseFormValidation";
import type { HcaFormValues } from "./hcaSchema";
import { STEP_FIELDS, STEP_INCOMPLETE, stepForField, type HcaStep } from "./hcaSteps";

/** El campo que se enfoca existe solo cuando su paso está montado: se espera a que entre. */
const FOCUS_AFTER_STEP_MS = 60;

/** Asistente de 4 pasos: qué falta, avanzar validando el paso y llevar el foco al campo pendiente. */
export function useHcaSteps(trigger: UseFormTrigger<HcaFormValues>, values: unknown) {
  const receipts = useReceipts();
  const [step, setStep] = useState<HcaStep>(1);

  const missing = useMemo(() => getHcaStepMissing(step, values as HcaStepValues), [step, values]);

  const revalidateStep = async () => {
    if (step === 4) await trigger();
    else await trigger(STEP_FIELDS[step]);
  };

  const focusField = (fieldId: string) => {
    const target = stepForField(fieldId);
    if (step !== target) setStep(target);
    setTimeout(() => focusFormFieldByName(fieldId), FOCUS_AFTER_STEP_MS);
  };

  const next = async () => {
    if (step === 4) return;
    if (!(await trigger(STEP_FIELDS[step]))) {
      receipts.failed(STEP_INCOMPLETE[step]);
      return;
    }
    setStep((step + 1) as HcaStep);
  };

  return { step, setStep, missing, next, revalidateStep, focusField };
}
