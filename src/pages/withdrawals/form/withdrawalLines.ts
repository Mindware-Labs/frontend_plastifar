import { computeLineValue, computeTotal, MAX_LINE_INPUT, MAX_PACK_DETAIL_CHARS } from "../../../lib/withdrawals.ts";
import type { TicketProductResponse } from "../../../types/api";
import type { MerchandiseWithdrawal } from "../../../types/withdrawals";
import type { WithdrawalLineDraft, WithdrawalLineFieldErrors } from "../WithdrawalLinesSpreadsheet";

/** Renglón prellenado al migrar desde otro formulario del ticket. */
export interface InitialWithdrawalLine {
  productId: string;
  quantity: string;
  quantityUnit: string;
  packDetail: string;
  unitPrice: string;
}

let nextKey = 1;

export function emptyLine(defaultProductId = "", productLabel?: string): WithdrawalLineDraft {
  return {
    key: nextKey++,
    productId: defaultProductId,
    productLabel,
    quantity: "",
    quantityUnit: "",
    packDetail: "",
    unitPrice: "",
  };
}

export function linesFromWithdrawal(withdrawal: MerchandiseWithdrawal): WithdrawalLineDraft[] {
  if (withdrawal.lines.length === 0) return [emptyLine()];
  return [...withdrawal.lines]
    .sort((a, b) => a.position - b.position)
    .map((line) => ({
      key: nextKey++,
      productId: String(line.productId),
      productLabel: `${line.productCode} · ${line.productName}`,
      quantity: String(line.quantity),
      quantityUnit: line.quantityUnit,
      packDetail: line.packDetail ?? "",
      unitPrice: line.unitPrice !== null ? String(line.unitPrice) : "",
    }));
}

/** En edición, los de la solicitud; si no, los migrados; si no, uno por producto del ticket; si no, uno vacío. */
export function initialWithdrawalLines({
  withdrawal,
  initialLines,
  ticketProducts,
}: {
  withdrawal?: MerchandiseWithdrawal;
  initialLines?: InitialWithdrawalLine[];
  ticketProducts: TicketProductResponse[];
}): WithdrawalLineDraft[] {
  if (withdrawal) return linesFromWithdrawal(withdrawal);
  if (initialLines && initialLines.length > 0) {
    return initialLines.map((l) => ({
      key: nextKey++,
      productId: l.productId ?? "",
      quantity: l.quantity ?? "",
      quantityUnit: l.quantityUnit || "",
      packDetail: l.packDetail ?? "",
      unitPrice: l.unitPrice ?? "",
    }));
  }
  if (ticketProducts.length > 0) {
    return ticketProducts.map((tp) => emptyLine(String(tp.productId), `${tp.productCode} · ${tp.productName}`));
  }
  return [emptyLine()];
}

/** Renglones de un borrador guardado; las claves se renuevan. */
export function linesFromDraft(lines: Partial<WithdrawalLineDraft>[]): WithdrawalLineDraft[] {
  return lines.map((l) => ({
    key: nextKey++,
    productId: l.productId ?? "",
    productLabel: l.productLabel,
    quantity: l.quantity ?? "",
    quantityUnit: l.quantityUnit ?? "",
    packDetail: l.packDetail ?? "",
    unitPrice: l.unitPrice ?? "",
  }));
}

export function parsePositiveDecimal(raw: string): number | null {
  const clean = raw.trim().replace(",", ".");
  if (!clean) return null;
  const num = Number(clean);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num;
}

/** Vacío es válido (sin precio); negativo o no numérico no. */
export function parseOptionalPrice(raw: string): { valid: boolean; value: number | null } {
  const clean = raw.trim().replace(",", ".");
  if (!clean) return { valid: true, value: null };
  const num = Number(clean);
  if (!Number.isFinite(num) || num < 0) return { valid: false, value: null };
  return { valid: true, value: num };
}

/** Mismo tope que WithdrawalRules: de valor, no de caracteres. */
export function unitPriceError(raw: string): string | undefined {
  const price = parseOptionalPrice(raw);
  if (!price.valid) return "Precio cero o mayor.";
  if (price.value !== null && price.value > MAX_LINE_INPUT) {
    return `Precio máximo: ${MAX_LINE_INPUT.toLocaleString("es-DO")}.`;
  }
  return undefined;
}

export function packDetailError(raw: string): string | undefined {
  return raw.trim().length > MAX_PACK_DETAIL_CHARS ? `Máximo ${MAX_PACK_DETAIL_CHARS} caracteres.` : undefined;
}

/** Errores de un renglón; vacío si está completo. */
export function lineFieldErrors(line: WithdrawalLineDraft): WithdrawalLineFieldErrors {
  const bucket: WithdrawalLineFieldErrors = {};
  if (!line.productId) bucket.productId = "Elige el producto del catálogo.";
  if (parsePositiveDecimal(line.quantity) === null) bucket.quantity = "Cantidad mayor que cero.";
  if (!line.quantityUnit.trim()) bucket.quantityUnit = "Indica la unidad (p. ej. CAJ).";
  else if (line.quantityUnit.trim().length > 5) bucket.quantityUnit = "Máximo 5 caracteres (p. ej. CAJ).";
  const packError = packDetailError(line.packDetail);
  if (packError) bucket.packDetail = packError;
  const priceError = unitPriceError(line.unitPrice);
  if (priceError) bucket.unitPrice = priceError;
  return bucket;
}

export function withdrawalLinesTotal(lines: readonly WithdrawalLineDraft[]): number {
  return computeTotal(
    lines.map((line) => computeLineValue(parsePositiveDecimal(line.quantity), parseOptionalPrice(line.unitPrice).value)),
  );
}
