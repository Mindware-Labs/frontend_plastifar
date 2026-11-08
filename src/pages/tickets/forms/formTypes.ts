import type { ComponentProps } from "react";
import type { EnterpriseFormPickerKey } from "../../../lib/enterpriseFormDrafts";
import type { CustomerClaim } from "../../../types/claims";
import type { DiscrepancyDetail, LoadDiscrepancy } from "../../../types/discrepancies";
import type { CorrectiveActionSheet } from "../../../types/quality";
import type { MerchandiseWithdrawal } from "../../../types/withdrawals";
import type { ClaimFormModal } from "../../claims/ClaimFormModal";
import type { DiscrepancyFormModal } from "../../discrepancies/DiscrepancyFormModal";
import type { HcaFormModal } from "../../quality/HcaFormModal";
import type { WithdrawalFormModal } from "../../withdrawals/WithdrawalFormModal";

export type EnterpriseFormType = "reclamacion" | "retiro" | "discrepancia" | "hca";

interface RegisteredFormBase {
  key: string;
  code: string;
  title: string;
  badgeText: string;
}

/** Formulario ya registrado en el ticket; `type` determina la forma de `data`. */
export type RegisteredFormItem =
  | (RegisteredFormBase & { type: "reclamacion"; data: CustomerClaim })
  | (RegisteredFormBase & { type: "retiro"; data: MerchandiseWithdrawal })
  | (RegisteredFormBase & { type: "discrepancia"; data: DiscrepancyDetail })
  | (RegisteredFormBase & { type: "hca"; data: CorrectiveActionSheet });

export type ClaimInitialData = ComponentProps<typeof ClaimFormModal>["initialData"];
export type WithdrawalInitialLines = ComponentProps<typeof WithdrawalFormModal>["initialLines"];
export type DiscrepancyInitialData = ComponentProps<typeof DiscrepancyFormModal>["initialData"];
export type HcaDefaults = ComponentProps<typeof HcaFormModal>["defaults"];

/** Formulario abierto en modo página: alta (sin registro) o edición, con los datos prellenados. */
export type FormEditorState =
  | { type: "reclamacion"; claim?: CustomerClaim; initialData?: ClaimInitialData }
  | { type: "retiro"; withdrawal?: MerchandiseWithdrawal; initialLines?: WithdrawalInitialLines }
  | { type: "discrepancia"; discrepancy?: LoadDiscrepancy; initialData?: DiscrepancyInitialData }
  | { type: "hca"; sheet?: CorrectiveActionSheet; defaults?: HcaDefaults };

export const FORM_TYPE_BY_PICKER: Record<EnterpriseFormPickerKey, EnterpriseFormType> = {
  Reclamacion: "reclamacion",
  RetiroMercancia: "retiro",
  DiscrepanciaCarga: "discrepancia",
  Hca: "hca",
};

/** Contexto del ticket con el que se prellenan los formularios nuevos. */
export interface NewFormContext {
  clientId: number | null | undefined;
  ticketId: number;
  /** Asunto del ticket o título de la tarea anfitriona. */
  subject: string;
}

export function newFormEditor(type: EnterpriseFormType, context: NewFormContext): FormEditorState {
  if (type === "hca") {
    return { type, defaults: { clientId: context.clientId ?? 0, ticketId: context.ticketId, description: context.subject } };
  }
  return { type };
}

export function existingFormEditor(form: RegisteredFormItem): FormEditorState {
  switch (form.type) {
    case "reclamacion":
      return { type: form.type, claim: form.data };
    case "retiro":
      return { type: form.type, withdrawal: form.data };
    case "discrepancia":
      return { type: form.type, discrepancy: form.data.discrepancy };
    case "hca":
      return { type: form.type, sheet: form.data };
  }
}
