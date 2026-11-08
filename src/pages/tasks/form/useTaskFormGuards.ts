import { useEffect, useEffectEvent, useMemo } from "react";
import type { UseFormClearErrors, UseFormGetValues, UseFormSetError, UseFormSetValue } from "react-hook-form";
import { pickDefaultSlaPolicyId, sortSlaPolicies } from "../../../lib/slaPolicyUi";
import type { SlaPolicy } from "../../../types/settings";
import type { TaskDetail } from "../../../types/tasks";
import { isPastDueDate, type TaskFormValues } from "../taskSchema";
import { DUE_DATE_PAST_MESSAGE, taskSlaPolicyChoice } from "./taskFormModel";

interface UseTaskSlaDefaultOptions {
  slaPolicies: SlaPolicy[] | null | undefined;
  task?: TaskDetail;
  getValues: UseFormGetValues<TaskFormValues>;
  setValue: UseFormSetValue<TaskFormValues>;
}

/** Sin política elegida, propone una en cuanto llegan las activas: la de la tarea, la de su prioridad o la predeterminada. */
export function useTaskSlaDefault({ slaPolicies, task, getValues, setValue }: UseTaskSlaDefaultOptions) {
  const applyDefault = useEffectEvent(() => {
    if (!slaPolicies?.length) return;
    if (getValues("slaPolicyId")) return;
    const choice = taskSlaPolicyChoice(sortSlaPolicies(slaPolicies), task);
    setValue("slaPolicyId", choice ?? pickDefaultSlaPolicyId(slaPolicies), { shouldValidate: true });
  });

  useEffect(() => {
    applyDefault();
  }, [slaPolicies, task?.id, task?.priority, task?.slaPolicyId]);
}

interface UseDueDateGuardOptions {
  isEdit: boolean;
  dueDate: string;
  dueTime: string;
  setError: UseFormSetError<TaskFormValues>;
  clearErrors: UseFormClearErrors<TaskFormValues>;
}

/** Al crear, una fecha límite ya pasada se marca en su campo en cuanto se elige; devuelve si lo está. */
export function useDueDateGuard({ isEdit, dueDate, dueTime, setError, clearErrors }: UseDueDateGuardOptions) {
  const dueDateIsPast = useMemo(
    () => !isEdit && dueDate.trim() !== "" && isPastDueDate(dueDate, dueTime),
    [isEdit, dueDate, dueTime],
  );

  useEffect(() => {
    if (isEdit) return;
    if (dueDateIsPast) {
      setError("dueDate", { type: "manual", message: DUE_DATE_PAST_MESSAGE });
    } else {
      clearErrors("dueDate");
    }
  }, [dueDateIsPast, isEdit, setError, clearErrors]);

  return dueDateIsPast;
}
