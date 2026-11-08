import { useEffect } from "react";
import type { UseFormGetValues, UseFormSetValue } from "react-hook-form";
import { pickDefaultSlaPolicyId } from "../../../lib/slaPolicyUi";
import type { TicketTopicOption } from "../../../types/api";
import type { SlaPolicy } from "../../../types/settings";
import { topicSlaPolicyId, type CreateTicketValues } from "./createTicketModel";

interface UseTicketRoutingDefaultsOptions {
  slaPolicies: SlaPolicy[] | null | undefined;
  topic: TicketTopicOption | undefined;
  getValues: UseFormGetValues<CreateTicketValues>;
  setValue: UseFormSetValue<CreateTicketValues>;
}

/**
 * Sin política elegida propone la predeterminada; al elegir motivo, aplica su departamento
 * y su política (o la predeterminada de su prioridad).
 */
export function useTicketRoutingDefaults({ slaPolicies, topic, getValues, setValue }: UseTicketRoutingDefaultsOptions) {
  useEffect(() => {
    if (!slaPolicies?.length) return;
    if (!getValues("slaPolicyId")) {
      setValue("slaPolicyId", pickDefaultSlaPolicyId(slaPolicies), { shouldValidate: true });
    }
  }, [slaPolicies, getValues, setValue]);

  useEffect(() => {
    const policies = slaPolicies ?? [];
    if (!topic || policies.length === 0) return;
    if (topic.defaultDepartmentId) setValue("departmentId", String(topic.defaultDepartmentId));
    const policyId = topicSlaPolicyId(topic, policies);
    if (policyId) setValue("slaPolicyId", policyId, { shouldValidate: true });
  }, [topic, slaPolicies, setValue]);
}
