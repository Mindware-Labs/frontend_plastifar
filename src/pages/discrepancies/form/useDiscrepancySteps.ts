import { useMemo, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { focusFormFieldByName, getDiscrepancyStepMissing } from "../../../lib/enterpriseFormValidation";
import { focusFormField } from "../../../lib/validationItems";
import type { DiscrepancyFormValues, DiscrepancyLineValues } from "./discrepancySchema";
import type { DiscrepancyStep } from "./useDiscrepancyDraft";
import type { SecurityChecks } from "./securityChecklist";

/** El campo que se enfoca existe solo cuando su paso está montado: se espera a que entre. */
const FOCUS_AFTER_STEP_MS = 60;

interface UseDiscrepancyStepsOptions {
  form: Pick<UseFormReturn<DiscrepancyFormValues>, "trigger" | "setValue" | "control">;
  linesCount: number;
  lines: Partial<DiscrepancyLineValues>[];
  ticketIdValue: string;
  discrepancyDate: string;
  checks: SecurityChecks;
  anyPositive: boolean;
  /** # Reclamo con que se completan las líneas que lo dejaron en blanco al pasar al paso 2. */
  derivedTicketNumber: string;
  setActiveLineIndex: (index: number) => void;
}

/** Asistente de 3 pasos: qué falta en cada uno, avanzar validando y llevar el foco al campo pendiente. */
export function useDiscrepancySteps({
  form,
  linesCount,
  lines,
  ticketIdValue,
  discrepancyDate,
  checks,
  anyPositive,
  derivedTicketNumber,
  setActiveLineIndex,
}: UseDiscrepancyStepsOptions) {
  const { trigger, setValue, control } = form;
  const [step, setStep] = useState<DiscrepancyStep>(1);

  const missing = useMemo(
    () =>
      getDiscrepancyStepMissing({
        step,
        ticketId: ticketIdValue,
        discrepancyDate,
        lines: lines as DiscrepancyLineValues[],
        checks,
        anyPositive,
      }),
    [step, ticketIdValue, discrepancyDate, lines, checks, anyPositive],
  );

  const revalidateStep = async () => {
    if (step === 1) await trigger("ticketId");
    else if (step === 2) await trigger("lines");
  };

  const focusField = (fieldId: string) => {
    if (fieldId === "ticketId" || fieldId === "discrepancy-date") {
      if (step !== 1) setStep(1);
      setTimeout(() => {
        if (fieldId === "ticketId") focusFormFieldByName("ticketId");
        else focusFormField("discrepancy-date");
      }, FOCUS_AFTER_STEP_MS);
      return;
    }
    const lineMatch = /^lines\.(\d+)\./.exec(fieldId);
    if (lineMatch) {
      setActiveLineIndex(Number(lineMatch[1]));
      if (step !== 2) setStep(2);
      setTimeout(() => focusFormFieldByName(fieldId), FOCUS_AFTER_STEP_MS);
      return;
    }
    if (fieldId.startsWith("security-check-")) {
      if (step !== 3) setStep(3);
      setTimeout(() => focusFormField(fieldId), FOCUS_AFTER_STEP_MS);
      return;
    }
    focusFormFieldByName(fieldId);
  };

  const next = async () => {
    if (step === 1) {
      const validTicket = await trigger("ticketId");
      if (!validTicket || !ticketIdValue || !discrepancyDate) return;
      for (let idx = 0; idx < linesCount; idx++) {
        if (!control._formValues.lines?.[idx]?.claimRef && derivedTicketNumber) {
          setValue(`lines.${idx}.claimRef`, derivedTicketNumber);
        }
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (await trigger("lines")) {
        setStep(3);
        return;
      }
      // Lleva a la primera línea con errores para que se vea qué falta.
      const lineErrors = control._formState.errors.lines;
      if (Array.isArray(lineErrors)) {
        const firstErrIdx = lineErrors.findIndex((err) => Boolean(err));
        if (firstErrIdx !== -1) setActiveLineIndex(firstErrIdx);
      }
    }
  };

  return { step, setStep, missing, next, revalidateStep, focusField };
}
