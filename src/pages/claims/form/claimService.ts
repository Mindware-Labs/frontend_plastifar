import { claimsApi } from "../../../api/claims";
import type { ClaimDetail, SaveClaimRequest } from "../../../types/claims";
import { buildTreatmentRequest } from "./claimFormValues";
import type { ClaimFormValues } from "./claimSchema";

/** Alta en el ticket o edición de la reclamación existente. */
export function saveClaimRecord(claimId: number | undefined, ticketId: number, request: SaveClaimRequest): Promise<ClaimDetail> {
  return claimId !== undefined ? claimsApi.update(claimId, request) : claimsApi.create(ticketId, request);
}

/** Aplica la decisión del paso 5: dejar Calidad para después o guardar el tratamiento (solo con permiso). */
export async function applyQualityDecision(saved: ClaimDetail, values: ClaimFormValues, canTreat: boolean): Promise<ClaimDetail> {
  if (values.qualityIntent === "waive") return claimsApi.waiveQualitySection(saved.claim.id);
  if (values.qualityIntent === "fill" && canTreat) return claimsApi.updateTreatment(saved.claim.id, buildTreatmentRequest(values));
  return saved;
}
