import { focusFormField } from "../../../lib/validationItems";
import { SLA_FIELD_ID } from "./taskFormModel";

/** Lleva al campo pendiente; la política SLA no tiene un control único, así que solo se desplaza hasta ella. */
export function focusTaskField(fieldId: string) {
  if (fieldId === SLA_FIELD_ID) {
    document.getElementById(SLA_FIELD_ID)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    return;
  }
  focusFormField(fieldId);
}
