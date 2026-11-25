import { Trash2 } from "lucide-react";
import { Fragment, type Ref } from "react";
import { LookupSelect, type LookupOption } from "../../../components/ui/LookupSelect";
import { resolveProductLabel, searchProductsWithPfi } from "../../../lib/lookups";
import { formatAmountOrPlain } from "../../../lib/numbers";
import { computeLineValue, MAX_PACK_DETAIL_CHARS } from "../../../lib/withdrawals";
import { parseOptionalPrice, parsePositiveDecimal } from "../form/withdrawalLines";
import { RowMotionCell } from "./RowMotionCell";
import {
  CELL_ERROR_FIELDS,
  cellInputClass,
  clampUnitPrice,
  normalizeUnit,
  QTY_COL_TIGHT_STYLE,
  QTY_COL_WIDTH,
  QTY_NUM_WIDTH,
  QTY_SUFFIX_WIDTH,
  QTY_UNIT_SUFFIX_MAX,
  sanitizeQuantity,
  type WithdrawalLineDraft,
  type WithdrawalLineFieldErrors,
} from "./spreadsheetCells";
import type { RowPhase } from "./useRowMotion";

interface WithdrawalLineRowProps {
  rowRef: Ref<HTMLTableRowElement>;
  baseId: string;
  line: WithdrawalLineDraft;
  index: number;
  phase: RowPhase;
  errors: WithdrawalLineFieldErrors;
  highlighted: boolean;
  /** Su número cambió al quitar o agregar otro renglón. */
  bumped: boolean;
  currency: string;
  recommendedOptions: LookupOption[];
  ticketLabels: Map<string, string>;
  /** Solo queda este renglón (o está saliendo): no se puede quitar. */
  removeDisabled: boolean;
  onPatch: (patch: Partial<WithdrawalLineDraft>) => void;
  onRemove: () => void;
}

/** Renglón de la planilla y, si hay errores en sus celdas estrechas, la franja que los explica debajo. */
export function WithdrawalLineRow({
  rowRef,
  baseId,
  line,
  index,
  phase,
  errors,
  highlighted,
  bumped,
  currency,
  recommendedOptions,
  ticketLabels,
  removeDisabled,
  onPatch,
  onRemove,
}: WithdrawalLineRowProps) {
  const lineValue = computeLineValue(parsePositiveDecimal(line.quantity), parseOptionalPrice(line.unitPrice).value);
  const selectedLabel = line.productLabel ?? (line.productId ? ticketLabels.get(line.productId) : undefined);
  const exiting = phase === "out" || phase === "arm";
  const errorId = (field: keyof WithdrawalLineFieldErrors) =>
    errors[field] ? `${baseId}-err-${line.key}-${field}` : undefined;
  const cellErrors = CELL_ERROR_FIELDS.filter(([field]) => errors[field]);
  const row = index + 1;

  return (
    <Fragment>
      <tr
        ref={rowRef}
        aria-hidden={exiting || undefined}
        className={`group border-b border-line-soft transition-colors duration-150 last:border-0 hover:bg-fill/80 motion-reduce:transition-none max-sm:relative max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-2 max-sm:gap-y-2.5 max-sm:px-3 max-sm:py-3 ${
          phase === "in" && !highlighted ? "animate-plf-apple-row-wash" : ""
        } ${highlighted ? "bg-brand-red/[0.03]" : ""} ${exiting ? "pointer-events-none" : ""}`}
      >
        <RowMotionCell
          phase={phase}
          innerClassName="py-2"
          className="border-r border-line-soft bg-zinc-50/40 text-center font-heading text-[11px] font-bold tabular-nums text-faint max-sm:col-span-2 max-sm:border-r-0 max-sm:bg-transparent max-sm:p-0 max-sm:text-left max-sm:uppercase max-sm:tracking-[0.08em]"
        >
          <span className="sm:hidden">Renglón </span>
          <span className={bumped ? "inline-block animate-plf-header-fade" : "inline-block"}>{row}</span>
        </RowMotionCell>
        <RowMotionCell label="Producto" phase={phase} innerClassName="py-1.5" className="max-w-0 border-r border-line-soft max-sm:col-span-2 max-sm:max-w-none max-sm:border-r-0 max-sm:p-0">
          <LookupSelect
            id={`${baseId}-product-${line.key}`}
            size="sm"
            className="min-w-0 max-w-full"
            value={line.productId}
            selectedLabel={selectedLabel}
            placeholder="Buscar código o descripción…"
            searchPlaceholder="Código o descripción…"
            recommendedOptions={recommendedOptions.length > 0 ? recommendedOptions : undefined}
            search={searchProductsWithPfi}
            resolveSelectedLabel={resolveProductLabel}
            onChange={(val) => onPatch({ productId: val, productLabel: undefined })}
            state={errors.productId ? "error" : "idle"}
            aria-label={`Producto fila ${row}`}
            aria-invalid={Boolean(errors.productId)}
            aria-describedby={errorId("productId")}
          />
          {errors.productId ? (
            <p id={errorId("productId")} className="mt-1 break-words text-[10px] font-medium leading-snug text-brand-red">
              {errors.productId}
            </p>
          ) : null}
        </RowMotionCell>
        <RowMotionCell
          label="Cantidad"
          phase={phase}
          style={QTY_COL_TIGHT_STYLE}
          innerClassName="py-1.5"
          className="border-r border-line-soft !px-0 text-center max-sm:!w-auto max-sm:!max-w-none max-sm:border-r-0 max-sm:text-left"
        >
          <div className="mx-auto flex items-center justify-center gap-1 max-sm:mx-0 max-sm:!w-full max-sm:justify-start" style={{ width: QTY_COL_WIDTH }}>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0"
              aria-label={`Cantidad fila ${row}`}
              aria-invalid={Boolean(errors.quantity)}
              aria-describedby={errorId("quantity")}
              value={line.quantity}
              onChange={(e) => {
                const next = sanitizeQuantity(e.target.value);
                if (next !== null) onPatch({ quantity: next });
              }}
              style={{ width: QTY_NUM_WIDTH }}
              className={`${cellInputClass(Boolean(errors.quantity), true, true)} shrink-0 max-sm:!h-10 max-sm:!w-20`}
            />
            <input
              type="text"
              maxLength={QTY_UNIT_SUFFIX_MAX}
              placeholder="CAJ"
              aria-label={`Unidad de cantidad fila ${row}`}
              aria-invalid={Boolean(errors.quantityUnit)}
              aria-describedby={errorId("quantityUnit")}
              value={line.quantityUnit}
              onChange={(e) => onPatch({ quantityUnit: normalizeUnit(e.target.value) })}
              style={{ width: QTY_SUFFIX_WIDTH }}
              className={`${cellInputClass(Boolean(errors.quantityUnit), true, true)} shrink-0 uppercase max-sm:!h-10 max-sm:!w-16`}
            />
          </div>
        </RowMotionCell>
        <RowMotionCell label="Empaque" phase={phase} innerClassName="py-1.5" className="border-r border-line-soft px-1.5 text-center max-sm:border-r-0 max-sm:p-0 max-sm:text-left">
          <input
            type="text"
            maxLength={MAX_PACK_DETAIL_CHARS}
            placeholder="14PAQ"
            aria-label={`Empaque fila ${row}`}
            aria-invalid={Boolean(errors.packDetail)}
            aria-describedby={errorId("packDetail")}
            value={line.packDetail}
            onChange={(e) => onPatch({ packDetail: e.target.value.toUpperCase() })}
            className={`${cellInputClass(Boolean(errors.packDetail), true, true)} w-full uppercase font-mono max-sm:!h-10`}
          />
        </RowMotionCell>
        <RowMotionCell label="Precio unitario" phase={phase} innerClassName="py-1.5" className="border-r border-line-soft px-1 text-center max-sm:border-r-0 max-sm:p-0 max-sm:text-left">
          <input
            type="text"
            inputMode="decimal"
            placeholder="0.00"
            aria-label={`Precio unitario fila ${row}`}
            aria-invalid={Boolean(errors.unitPrice)}
            aria-describedby={errorId("unitPrice")}
            value={line.unitPrice}
            onChange={(e) => onPatch({ unitPrice: clampUnitPrice(e.target.value) })}
            className={`${cellInputClass(Boolean(errors.unitPrice), true, true)} w-full max-sm:!h-10`}
          />
        </RowMotionCell>
        <RowMotionCell label="Valor" phase={phase} innerClassName="py-1.5" className="border-r border-line-soft text-center max-sm:border-r-0 max-sm:p-0 max-sm:text-left">
          <span className="block px-1 font-medium tabular-nums text-[12px] text-ink max-sm:px-0 max-sm:pt-2 max-sm:text-[14px] max-sm:font-semibold">
            {lineValue === null ? "—" : formatAmountOrPlain(lineValue, currency || null)}
          </span>
        </RowMotionCell>
        <RowMotionCell phase={phase} innerClassName="py-1.5" className="text-center max-sm:absolute max-sm:right-1 max-sm:top-1.5 max-sm:p-0">
          <button
            type="button"
            title={`Quitar fila ${row}`}
            aria-label={`Quitar fila ${row}`}
            disabled={removeDisabled}
            onClick={onRemove}
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-faint transition-[color,background-color,transform] duration-150 ease-plf-spring hover:bg-zinc-100 hover:text-brand-red active:scale-[0.92] disabled:cursor-not-allowed disabled:opacity-30 motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            <Trash2 className="size-3.5" />
          </button>
        </RowMotionCell>
      </tr>
      {cellErrors.length > 0 && !exiting ? (
        <tr className="border-b border-line-soft bg-brand-red/[0.02] max-sm:block">
          <td aria-hidden className="border-r border-line-soft bg-zinc-50/40 max-sm:hidden" />
          <td colSpan={6} className="px-2 pb-2 pt-1 max-sm:block max-sm:px-3">
            <ul className="flex flex-wrap gap-x-4 gap-y-0.5 text-[10.5px] font-medium leading-snug text-brand-red">
              {cellErrors.map(([field, label]) => (
                <li key={field} id={errorId(field)}>
                  <span className="font-semibold">{label}:</span> {errors[field]}
                </li>
              ))}
            </ul>
          </td>
        </tr>
      ) : null}
    </Fragment>
  );
}
