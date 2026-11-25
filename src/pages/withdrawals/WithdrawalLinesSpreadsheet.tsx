import { Plus } from "lucide-react";
import { useId, useMemo } from "react";
import { Button } from "../../components/ui/Button";
import { DataTable, HeadRow, Td, Th } from "../../components/ui/DataTable";
import { formatAmountOrPlain } from "../../lib/numbers";
import { ticketProductLabelMap, ticketProductsToLookupOptions } from "../../lib/ticketProducts";
import type { TicketProductResponse } from "../../types/api";
import {
  QTY_COL_TIGHT_STYLE,
  QTY_COL_WIDTH,
  showLinesTotal,
  type WithdrawalLineDraft,
  type WithdrawalLineFieldErrors,
} from "./lines/spreadsheetCells";
import { useRowMotion } from "./lines/useRowMotion";
import { WithdrawalLineRow } from "./lines/WithdrawalLineRow";

interface WithdrawalLinesSpreadsheetProps {
  lines: WithdrawalLineDraft[];
  currency: string;
  ticketProducts?: TicketProductResponse[];
  linesError?: string;
  byLine: Record<number, WithdrawalLineFieldErrors>;
  totalValue: number;
  highlightLineKey?: number | null;
  rowRef?: (key: number, el: HTMLTableRowElement | null) => void;
  onPatch: (key: number, patch: Partial<WithdrawalLineDraft>) => void;
  onAddLine: () => void;
  onRemoveLine: (key: number) => void;
}

/** Sin productos del ticket: constante para que los useMemo no se recalculen en cada render. */
const NO_TICKET_PRODUCTS: TicketProductResponse[] = [];

const HEAD_CELL = "border-r border-line-soft bg-zinc-50/90";

/** Renglones PF-FOR-068 en planilla: producto, cantidad con unidad, empaque, precio y valor, con el total al pie. */
export function WithdrawalLinesSpreadsheet({
  lines,
  currency,
  ticketProducts = NO_TICKET_PRODUCTS,
  linesError,
  byLine,
  totalValue,
  highlightLineKey,
  rowRef,
  onPatch,
  onAddLine,
  onRemoveLine,
}: WithdrawalLinesSpreadsheetProps) {
  const baseId = useId();
  const { phaseFor, bumpedKeys, requestRemove, liveCount, registerRow } = useRowMotion({ lines, onRemoveLine, rowRef });
  const recommendedOptions = useMemo(() => ticketProductsToLookupOptions(ticketProducts), [ticketProducts]);
  const ticketLabels = useMemo(() => ticketProductLabelMap(ticketProducts), [ticketProducts]);

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="overflow-hidden rounded-xl border border-line bg-white shadow-2xs">
        <DataTable fixed bare className="overflow-x-auto" tableClassName="max-sm:block">
          <colgroup className="max-sm:hidden">
            <col className="w-10" />
            <col style={{ width: "42%" }} />
            <col style={{ width: QTY_COL_WIDTH, maxWidth: QTY_COL_WIDTH }} />
            <col className="w-[5.25rem]" />
            <col className="w-[4.35rem]" />
            <col className="w-[8.75rem]" />
            <col className="w-11" />
          </colgroup>
          <thead className="max-sm:hidden">
            <HeadRow>
              <Th className={`${HEAD_CELL} text-center`}>#</Th>
              <Th className={HEAD_CELL}>Producto</Th>
              <Th style={QTY_COL_TIGHT_STYLE} className={`${HEAD_CELL} !px-0 text-center`}>
                Cant.
              </Th>
              <Th className={`${HEAD_CELL} text-center`}>Empaque</Th>
              <Th className={`${HEAD_CELL} text-center`}>P. unit.</Th>
              <Th className={`${HEAD_CELL} text-center`}>Valor</Th>
              <Th className="bg-zinc-50/90 sr-only">Acciones</Th>
            </HeadRow>
          </thead>
          <tbody className="max-sm:block">
            {lines.map((line, index) => {
              const phase = phaseFor(line.key);
              return (
                <WithdrawalLineRow
                  key={line.key}
                  rowRef={registerRow(line.key)}
                  baseId={baseId}
                  line={line}
                  index={index}
                  phase={phase}
                  errors={byLine[line.key] ?? {}}
                  highlighted={highlightLineKey === line.key}
                  bumped={bumpedKeys.has(line.key)}
                  currency={currency}
                  recommendedOptions={recommendedOptions}
                  ticketLabels={ticketLabels}
                  removeDisabled={liveCount <= 1 || phase === "out" || phase === "arm"}
                  onPatch={(patch) => onPatch(line.key, patch)}
                  onRemove={() => requestRemove(line.key)}
                />
              );
            })}
          </tbody>
          <tfoot className="max-sm:block">
            <tr className="border-t border-line bg-zinc-50/80 max-sm:flex max-sm:items-center max-sm:justify-between max-sm:px-3 max-sm:py-2.5">
              <Td
                colSpan={5}
                className="border-r border-line-soft py-2.5 text-right font-heading text-[10px] font-bold uppercase tracking-[0.08em] text-faint max-sm:border-r-0 max-sm:p-0 max-sm:text-left"
              >
                Total ({currency})
              </Td>
              <Td className="border-r border-line-soft py-2.5 text-center font-semibold tabular-nums text-[13px] text-ink max-sm:border-r-0 max-sm:p-0">
                {showLinesTotal(totalValue, lines) ? formatAmountOrPlain(totalValue, currency || null) : "—"}
              </Td>
              <Td className="max-sm:hidden" />
            </tr>
          </tfoot>
        </DataTable>
      </div>

      {linesError ? <p className="text-[12px] font-medium text-brand-red">{linesError}</p> : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11.5px] leading-relaxed text-faint">
          Renglones del PF-FOR-068 · «Cant.» incluye unidad (p. ej. 3 + CAJ); «Empaque» es el detalle del bulto (p. ej. 14PAQ).
        </p>
        <Button type="button" size="sm" variant="secondary" onClick={onAddLine}>
          <Plus className="size-3.5" />
          <span>Agregar fila</span>
        </Button>
      </div>
    </div>
  );
}
