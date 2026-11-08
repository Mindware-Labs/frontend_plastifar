import { controlBaseUnsized } from "../../../components/ui/fieldStyles.ts";
import { MAX_UNIT_PRICE_DECIMALS } from "../../../lib/withdrawals.ts";
import { parseOptionalPrice } from "../form/withdrawalLines.ts";

export interface WithdrawalLineDraft {
  key: number;
  productId: string;
  productLabel?: string;
  quantity: string;
  quantityUnit: string;
  packDetail: string;
  unitPrice: string;
}

export interface WithdrawalLineFieldErrors {
  productId?: string;
  quantity?: string;
  quantityUnit?: string;
  packDetail?: string;
  unitPrice?: string;
}

/** Acotaciones visuales PF-FOR-068 (celdas estrechas tipo planilla). */
export const QTY_UNIT_SUFFIX_MAX = 5;
export const QTY_NUM_WIDTH = "3.25rem";
export const QTY_SUFFIX_WIDTH = "2.65rem";
/** Número + sufijo + gap-1; celda Cant. sin padding lateral. */
export const QTY_COL_WIDTH = "6.15rem";

export const QTY_COL_TIGHT_STYLE = {
  width: QTY_COL_WIDTH,
  maxWidth: QTY_COL_WIDTH,
  paddingLeft: 0,
  paddingRight: 0,
} as const;

/** Errores de las celdas estrechas: se leen en una franja bajo la fila, no en la celda. */
export const CELL_ERROR_FIELDS = [
  ["quantity", "Cantidad"],
  ["quantityUnit", "Unidad"],
  ["packDetail", "Empaque"],
  ["unitPrice", "Precio unitario"],
] as const satisfies ReadonlyArray<readonly [keyof WithdrawalLineFieldErrors, string]>;

/** Coma como punto; null si no es un número en escritura (se ignora la tecla). */
export function sanitizeQuantity(raw: string): string | null {
  const next = raw.replace(",", ".");
  return next !== "" && !/^\d*\.?\d*$/.test(next) ? null : next;
}

export function normalizeUnit(raw: string): string {
  return raw.toUpperCase().slice(0, QTY_UNIT_SUFFIX_MAX);
}

/** Solo dígitos y un separador decimal; el tope es de valor y lo valida el formulario, aquí solo los decimales. */
export function clampUnitPrice(raw: string): string {
  const cleaned = raw.replace(",", ".").replace(/[^0-9.]/g, "");
  const firstDot = cleaned.indexOf(".");
  if (firstDot === -1) return cleaned;
  const decimals = cleaned.slice(firstDot + 1).replace(/\./g, "").slice(0, MAX_UNIT_PRICE_DECIMALS);
  return `${cleaned.slice(0, firstDot)}.${decimals}`;
}

/** El total se muestra si suma algo o si al menos un renglón tiene precio (aunque sea cero). */
export function showLinesTotal(totalValue: number, lines: readonly Pick<WithdrawalLineDraft, "unitPrice">[]): boolean {
  return totalValue > 0 || lines.some((l) => parseOptionalPrice(l.unitPrice).value !== null);
}

export function cellInputClass(hasError: boolean, compact?: boolean, centered?: boolean): string {
  return `${controlBaseUnsized} h-8 min-w-0 tabular-nums ${compact ? "px-1.5 text-[11px]" : "w-full px-2 text-[12px]"} ${
    centered ? "text-center" : ""
  } ${
    hasError
      ? "border-brand-red/70 bg-brand-red/[0.02] focus:border-brand-red focus:ring-2 focus:ring-brand-red/12"
      : "border-line focus:border-brand-red focus:ring-2 focus:ring-brand-red/10"
  }`;
}
