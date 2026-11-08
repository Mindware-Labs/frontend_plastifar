import type { SaveWithdrawalRequest, WithdrawalErrorOrigin, WithdrawalReason } from "../../../types/withdrawals";
import type { WithdrawalLineDraft } from "../WithdrawalLinesSpreadsheet";
import { parseOptionalPrice, parsePositiveDecimal } from "./withdrawalLines.ts";

export interface WithdrawalFields {
  selectedTicketId: string;
  requestDate: string;
  reason: WithdrawalReason;
  errorOrigin: string;
  currency: string;
  lines: WithdrawalLineDraft[];
}

/**
 * Cuerpo para la API ya validado: unidades y empaque en mayúsculas, y moneda solo si algún renglón
 * tiene precio; un origen distinto de Vendedor o Almacén se envía como «ninguno».
 */
export function buildWithdrawalRequest(fields: Omit<WithdrawalFields, "selectedTicketId">): SaveWithdrawalRequest {
  const hasAnyPrice = fields.lines.some((l) => parseOptionalPrice(l.unitPrice).value !== null);
  const resolvedOrigin: WithdrawalErrorOrigin | null =
    fields.errorOrigin === "Vendedor" || fields.errorOrigin === "Almacén" ? fields.errorOrigin : null;

  return {
    requestDate: fields.requestDate,
    reason: fields.reason,
    errorOrigin: resolvedOrigin,
    currency: hasAnyPrice ? fields.currency : null,
    lines: fields.lines.map((line) => ({
      productId: Number(line.productId),
      quantity: parsePositiveDecimal(line.quantity)!,
      quantityUnit: line.quantityUnit.trim().toUpperCase(),
      packDetail: line.packDetail.trim() ? line.packDetail.trim().toUpperCase() : null,
      unitPrice: parseOptionalPrice(line.unitPrice).value,
    })),
  };
}

/** Huella de lo editable para saber si hay cambios; las claves y etiquetas de renglón no cuentan. */
export function withdrawalSnapshot(fields: WithdrawalFields): string {
  return JSON.stringify({
    selectedTicketId: fields.selectedTicketId,
    requestDate: fields.requestDate,
    reason: fields.reason,
    errorOrigin: fields.errorOrigin,
    currency: fields.currency,
    lines: fields.lines.map((l) => ({
      productId: l.productId,
      quantity: l.quantity,
      quantityUnit: l.quantityUnit,
      packDetail: l.packDetail,
      unitPrice: l.unitPrice,
    })),
  });
}
