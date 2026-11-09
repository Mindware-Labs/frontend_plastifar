import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { FieldState } from "../../../components/ui/Field";
import {
  durationToMinutes,
  minutesToDuration,
  workdayMinutes,
  type SlaTimeUnit,
} from "../../../lib/sla";
import type { SlaPolicy } from "../../../types/settings";
import {
  slaFormDefaults,
  slaFormMissingItems,
  slaFormSchema,
  type SlaFormValues,
} from "./slaFormModel";

/** Formulario de la política con lo que falta para guardar, el estado visual de cada campo y los minutos calculados. */
export function useSlaForm(policy: SlaPolicy | undefined) {
  // Initial duration decomposition
  const initialResDuration = useMemo(() => {
    if (!policy) return { value: "", unit: "horas" as SlaTimeUnit };
    const perDay = workdayMinutes(policy);
    return minutesToDuration(policy.resolutionMinutes, policy.businessHoursOnly, perDay, policy.workDays.length);
  }, [policy]);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, touchedFields, isSubmitted, isSubmitting },
  } = useForm<SlaFormValues>({
    resolver: zodResolver(slaFormSchema),
    mode: "onSubmit",
    reValidateMode: "onChange",
    defaultValues: slaFormDefaults(policy, initialResDuration),
  });

  function stateOf(field: keyof SlaFormValues): FieldState {
    if (errors[field] && (isSubmitted || touchedFields[field])) return "error";
    return touchedFields[field] ? "valid" : "idle";
  }

  const selectedType = useWatch({ control, name: "type" });
  const selectedPriority = useWatch({ control, name: "priority" });
  const businessHoursOnly = useWatch({ control, name: "businessHoursOnly" });
  const workdayStart = useWatch({ control, name: "workdayStart" });
  const workdayEnd = useWatch({ control, name: "workdayEnd" });
  const workDays = useWatch({ control, name: "workDays" });

  const resolutionQty = useWatch({ control, name: "resolutionQty" });
  const resolutionUnit = useWatch({ control, name: "resolutionUnit" });
  const policyName = useWatch({ control, name: "name" }) ?? "";

  const slaFormMissing = useMemo(
    () =>
      slaFormMissingItems({
        policyName,
        selectedPriority,
        resolutionQty,
        businessHoursOnly,
        workdayStart,
        workdayEnd,
        workDays,
      }),
    [policyName, selectedPriority, resolutionQty, businessHoursOnly, workdayEnd, workdayStart, workDays],
  );

  const perWorkday = workdayMinutes({
    businessHoursOnly,
    workdayStart,
    workdayEnd,
  });

  const computedResolutionMinutes = useMemo(() => {
    return durationToMinutes(
      Number(resolutionQty) || 0,
      resolutionUnit,
      businessHoursOnly,
      perWorkday,
      workDays?.length ?? 5,
    );
  }, [resolutionQty, resolutionUnit, businessHoursOnly, perWorkday, workDays]);

  const nameError = isSubmitted || touchedFields.name ? errors.name?.message : undefined;

  return {
    control,
    register,
    handleSubmit,
    setValue,
    errors,
    isSubmitting,
    stateOf,
    nameError,
    selectedType,
    selectedPriority,
    businessHoursOnly,
    workdayStart,
    workdayEnd,
    workDays,
    resolutionQty,
    resolutionUnit,
    slaFormMissing,
    perWorkday,
    computedResolutionMinutes,
  };
}
