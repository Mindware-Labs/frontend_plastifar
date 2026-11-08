import { useMemo, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { focusFormFieldByName, getClaimStepMissing } from "../../../lib/enterpriseFormValidation";
import type { ClaimFormValues } from "./claimSchema";
import { CLAIM_STEP_FIELDS, claimFieldLocation, type ClaimStep } from "./claimSteps";

/** El campo que se enfoca existe solo cuando su paso está montado: se espera a que entre. */
const FOCUS_AFTER_STEP_MS = 60;

interface UseClaimStepsOptions {
  form: Pick<UseFormReturn<ClaimFormValues>, "trigger" | "getValues" | "control">;
  values: unknown;
  /** Nombre del motivo elegido: «Otros» exige detalle. */
  topicName: string;
  canTreat: boolean;
  /** Marca el error de «Otros» si falta; true si se puede seguir. */
  validateReasonOther: (values: ClaimFormValues) => boolean;
  setActiveLineIndex: (index: number) => void;
}

/** Asistente de 5 pasos: qué falta, avanzar validando el paso y llevar el foco al campo pendiente. */
export function useClaimSteps({ form, values, topicName, canTreat, validateReasonOther, setActiveLineIndex }: UseClaimStepsOptions) {
  const { trigger, getValues, control } = form;
  const [step, setStep] = useState<ClaimStep>(1);

  const missing = useMemo(
    () => getClaimStepMissing(step, values as ClaimFormValues, topicName, { canFillQuality: canTreat }),
    [step, values, topicName, canTreat],
  );

  const revalidateStep = async () => {
    await trigger(CLAIM_STEP_FIELDS[step]);
  };

  const focusField = (fieldId: string) => {
    const location = claimFieldLocation(fieldId);
    if (step !== location.step) setStep(location.step);
    if (location.lineIndex !== undefined) setActiveLineIndex(location.lineIndex);
    setTimeout(() => focusFormFieldByName(fieldId), FOCUS_AFTER_STEP_MS);
  };

  const next = async () => {
    if (step === 5) return;
    const ok = await trigger(CLAIM_STEP_FIELDS[step]);
    if (step === 2 && ok && !validateReasonOther(getValues())) return;
    if (step === 3 && !ok) {
      // Lleva a la primera línea con errores para que se vea qué falta.
      const lineErrors = control._formState.errors.lines;
      if (Array.isArray(lineErrors)) {
        const firstErrIdx = lineErrors.findIndex((err) => Boolean(err));
        if (firstErrIdx !== -1) setActiveLineIndex(firstErrIdx);
      }
      return;
    }
    if (ok) setStep((step + 1) as ClaimStep);
  };

  return { step, setStep, missing, next, revalidateStep, focusField };
}
