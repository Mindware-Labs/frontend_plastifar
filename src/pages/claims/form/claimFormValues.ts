import { formatPhoneNumber } from "../../../lib/format.ts";
import { toNumberOrNull } from "../../../lib/numbers.ts";
import { today } from "../../../lib/quality.ts";
import {
  topicRequiresOther,
  type ClaimAffectedArea,
  type ClaimDefectFoundDuring,
  type ClaimTreatmentRequest,
  type CustomerClaim,
  type SaveClaimRequest,
} from "../../../types/claims.ts";
import type { TicketTopicResponse } from "../../../types/api";
import { emptyClaimLine, type ClaimFormValues, type ClaimLineValues, type QualityIntent } from "./claimSchema.ts";

/** Líneas prellenadas al migrar desde otro formulario del ticket. */
export interface ClaimInitialData {
  invoiceRef?: string;
  description?: string;
  lines?: Array<{
    productId: string;
    unitsPurchased?: string;
    defectiveQuantity?: string;
    invoicedQuantity?: string;
    receivedQuantity?: string;
    unitPrice?: string;
  }>;
}

const numberOrEmpty = (value: number | null) => (value === null ? "" : String(value));

const boolToForm = (value: boolean | null | undefined) => (value === null || value === undefined ? "" : value ? "si" : "no");

const boolFromForm = (value: string) => (value === "" ? null : value === "si");

const blank = (value: string) => (value.trim() === "" ? null : value.trim());

/** Primer teléfono con contenido entre los candidatos, en orden de preferencia. */
export function pickPhone(...candidates: (string | null | undefined)[]): string {
  for (const raw of candidates) {
    const value = raw?.trim();
    if (value) return value;
  }
  return "";
}

/** En edición, si Calidad ya se descartó o tiene algo escrito, el paso 5 abre en esa opción. */
export function inferQualityIntent(claim: CustomerClaim | undefined): QualityIntent {
  if (!claim) return "";
  if (claim.qualitySectionWaived) return "waive";
  const anyTreatment =
    claim.firstResponseCorrection ||
    claim.requiresCorrectiveAction !== null ||
    claim.customerSatisfied !== null ||
    claim.rootCauseAnalysis ||
    claim.correctiveActions ||
    claim.observations;
  return anyTreatment ? "fill" : "";
}

function linesFor(claim: CustomerClaim | undefined, initialData: ClaimInitialData | undefined): ClaimLineValues[] {
  if (claim) {
    return claim.lines.map((line) => ({
      productId: String(line.productId),
      unitsPurchased: numberOrEmpty(line.unitsPurchased),
      defectiveQuantity: numberOrEmpty(line.defectiveQuantity),
      invoicedQuantity: numberOrEmpty(line.invoicedQuantity),
      receivedQuantity: numberOrEmpty(line.receivedQuantity),
      unitPrice: numberOrEmpty(line.unitPrice),
    }));
  }
  if (initialData?.lines && initialData.lines.length > 0) {
    return initialData.lines.map((line) => ({
      productId: String(line.productId),
      unitsPurchased: line.unitsPurchased ?? "",
      defectiveQuantity: line.defectiveQuantity ?? "",
      invoicedQuantity: line.invoicedQuantity ?? "",
      receivedQuantity: line.receivedQuantity ?? "",
      unitPrice: line.unitPrice ?? "",
    }));
  }
  return [emptyClaimLine()];
}

interface DefaultValuesInput {
  claim: CustomerClaim | undefined;
  initialData: ClaimInitialData | undefined;
  ticketTopicId: number | null | undefined;
  /** Contacto y teléfono del ticket y del cliente: sugerencias que en edición ceden a lo guardado. */
  contact: { name?: string | null; phone?: string | null; clientPhone?: string | null; clientContactPersonName?: string | null };
  /** Moneda de la región de quien registra (DOP en RD, GTQ en Guatemala); lo guardado manda en edición. */
  defaultCurrency?: string;
}

export function buildClaimDefaultValues({
  claim,
  initialData,
  ticketTopicId,
  contact,
  defaultCurrency = "DOP",
}: DefaultValuesInput): ClaimFormValues {
  const suggestedPhone = pickPhone(claim?.contactPhone, claim?.clientPhone, contact.phone, contact.clientPhone);
  return {
    claimDate: claim?.claimDate ?? today(),
    country: claim?.country ?? "",
    contactName: claim?.contactName ?? contact.name ?? contact.clientContactPersonName ?? "",
    contactPhone: suggestedPhone ? formatPhoneNumber(suggestedPhone) : "",
    topicId: claim?.topicId ? String(claim.topicId) : ticketTopicId ? String(ticketTopicId) : "",
    reasonOther: claim?.reasonOther ?? "",
    affectedAreas: claim?.affectedAreas ?? [],
    plantIds: claim?.plants.map((plant) => String(plant.id)) ?? [],
    productionLot: claim?.productionLot ?? "",
    invoiceRef: claim?.invoiceRef ?? initialData?.invoiceRef ?? "",
    poNumber: claim?.poNumber ?? "",
    unitsToReturn: numberOrEmpty(claim?.unitsToReturn ?? null),
    defectFoundDuring: claim?.defectFoundDuring ?? "",
    currency: claim?.currency ?? defaultCurrency,
    description: claim?.description ?? initialData?.description ?? "",
    comments: claim?.comments ?? "",
    receivedAt: claim?.receivedAt ?? today(),
    firstCustomerContactAt: claim?.firstCustomerContactAt ?? "",
    lines: linesFor(claim, initialData),
    qualityIntent: inferQualityIntent(claim),
    firstResponseCorrection: claim?.firstResponseCorrection ?? "",
    requiresCorrectiveAction: boolToForm(claim?.requiresCorrectiveAction),
    rootCauseAnalysis: claim?.rootCauseAnalysis ?? "",
    correctiveActions: claim?.correctiveActions ?? "",
    customerSatisfied: boolToForm(claim?.customerSatisfied),
    treatmentObservations: claim?.observations ?? "",
  };
}

/** Motivos activos; el de la reclamación guardada se conserva aunque se haya desactivado. */
export function claimTopicOptions(
  topics: TicketTopicResponse[],
  savedTopic: { id: number; reason: string } | null,
): { value: string; label: string }[] {
  const active = topics.filter((t) => t.isActive).map((t) => ({ value: String(t.id), label: t.name }));
  if (savedTopic && !active.some((o) => o.value === String(savedTopic.id))) {
    return [{ value: String(savedTopic.id), label: savedTopic.reason }, ...active];
  }
  return active;
}

export const hasAnyPrice = (lines: readonly Pick<ClaimLineValues, "unitPrice">[] | undefined) =>
  (lines ?? []).some((line) => line.unitPrice.trim() !== "");

/** Con un motivo «Otros», el detalle es obligatorio; devuelve el aviso o null. */
export function reasonOtherError(topicName: string, reasonOther: string): string | null {
  if (!topicRequiresOther(topicName) || reasonOther.trim().length >= 3) return null;
  return "Especifica el motivo: entre 3 y 200 caracteres";
}

export function buildClaimRequest(values: ClaimFormValues, topicName: string): SaveClaimRequest {
  return {
    claimDate: values.claimDate,
    country: blank(values.country),
    contactName: blank(values.contactName),
    contactPhone: blank(values.contactPhone),
    clientPhone: null,
    topicId: Number(values.topicId),
    reasonOther: topicRequiresOther(topicName) ? blank(values.reasonOther) : null,
    affectedAreas: values.affectedAreas as ClaimAffectedArea[],
    plantIds: values.plantIds.map(Number),
    productionLot: blank(values.productionLot),
    invoiceRef: blank(values.invoiceRef),
    poNumber: blank(values.poNumber),
    unitsToReturn: toNumberOrNull(values.unitsToReturn),
    defectFoundDuring: values.defectFoundDuring === "" ? null : (values.defectFoundDuring as ClaimDefectFoundDuring),
    // La moneda solo viaja si alguna línea lleva precio o si se eligió expresamente.
    currency: hasAnyPrice(values.lines) || values.currency !== "" ? values.currency : null,
    description: values.description.trim(),
    comments: blank(values.comments),
    receivedAt: values.receivedAt === "" ? null : values.receivedAt,
    firstCustomerContactAt: values.firstCustomerContactAt === "" ? null : values.firstCustomerContactAt,
    lines: values.lines.map((line) => ({
      productId: Number(line.productId),
      unitsPurchased: toNumberOrNull(line.unitsPurchased),
      defectiveQuantity: toNumberOrNull(line.defectiveQuantity),
      invoicedQuantity: toNumberOrNull(line.invoicedQuantity),
      receivedQuantity: toNumberOrNull(line.receivedQuantity),
      unitPrice: toNumberOrNull(line.unitPrice),
    })),
  };
}

export function buildTreatmentRequest(values: ClaimFormValues): ClaimTreatmentRequest {
  return {
    firstResponseCorrection: blank(values.firstResponseCorrection),
    requiresCorrectiveAction: boolFromForm(values.requiresCorrectiveAction),
    rootCauseAnalysis: blank(values.rootCauseAnalysis),
    correctiveActions: blank(values.correctiveActions),
    customerSatisfied: boolFromForm(values.customerSatisfied),
    observations: blank(values.treatmentObservations),
  };
}
