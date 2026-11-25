import { Building2, Package, UserCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDay, formatInstant } from "../../lib/dates";
import { formatAmount, formatPrice, formatQuantity } from "../../lib/numbers";
import type { MerchandiseWithdrawal } from "../../types/withdrawals";
import { SummaryCell, SummaryRow, SummaryTable } from "../tickets/forms/summaries/SummaryParts";
import { WithdrawalStatusBadge } from "./WithdrawalStatusBadge";

interface WithdrawalExecutiveSummaryProps {
  withdrawal: MerchandiseWithdrawal;
}

export function WithdrawalExecutiveSummary({ withdrawal }: WithdrawalExecutiveSummaryProps) {
  const kpiLabelClass = "font-heading text-[10px] font-semibold text-faint";
  const sectionTitleClass = "font-heading text-[11px] font-semibold text-zinc-700";
  const fieldLabelClass = "text-[10.5px] font-medium text-faint";

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-line bg-white p-4.5 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 text-left">
            <div className="flex flex-wrap items-center justify-start gap-2">
              <h3 className="text-base font-bold text-ink">Solicitud de retiro de mercancía</h3>
              <WithdrawalStatusBadge status={withdrawal.status} />
            </div>
            <p className="mt-1 text-[11.5px] text-faint">
              Vinculada al ticket{" "}
              <Link
                to={`/tickets/${withdrawal.ticketId}`}
                className="font-mono font-medium text-ink hover:text-brand-red transition-colors"
              >
                #{withdrawal.ticketNumber}
              </Link>
              {withdrawal.ticketSubject ? ` · ${withdrawal.ticketSubject}` : ""}
            </p>
          </div>
          {withdrawal.withdrawnAt && (
            <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/50 px-3 py-1.5 text-right">
              <span className="block font-heading text-[10px] font-semibold text-emerald-800">Mercancía retirada</span>
              <span className="text-[11px] text-emerald-700">{formatInstant(withdrawal.withdrawnAt)}</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-line bg-zinc-50/60 p-3.5 shadow-3xs">
          <span className={kpiLabelClass}>Número de solicitud</span>
          <p className="mt-1 font-mono text-sm font-bold text-ink">{withdrawal.number}</p>
        </div>
        <div className="rounded-xl border border-line bg-zinc-50/60 p-3.5 shadow-3xs">
          <span className={kpiLabelClass}>Fecha solicitada</span>
          <p className="mt-1 text-sm font-semibold text-ink">{formatDay(withdrawal.requestDate)}</p>
        </div>
        <div className="rounded-xl border border-line bg-zinc-50/60 p-3.5 shadow-3xs">
          <span className={kpiLabelClass}>Motivo</span>
          <p className="mt-1 text-sm font-semibold text-ink">{withdrawal.reason}</p>
        </div>
        <div className="rounded-xl border border-line bg-zinc-50/60 p-3.5 shadow-3xs">
          <span className={kpiLabelClass}>Valor total</span>
          <p className="mt-1 text-sm font-bold tabular-nums text-ink">
            {withdrawal.currency ? formatAmount(withdrawal.totalValue, withdrawal.currency) : formatQuantity(withdrawal.totalValue)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-2 border-b border-line-soft pb-2.5">
          <Building2 className="h-4 w-4 text-faint" />
          <h4 className={sectionTitleClass}>Datos generales</h4>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
          <div>
            <span className={fieldLabelClass}>Cliente</span>
            <p className="mt-0.5 font-semibold text-ink">{withdrawal.clientName}</p>
          </div>
          <div>
            <span className={fieldLabelClass}>Registrado por</span>
            <p className="mt-0.5 text-ink">{withdrawal.requestedByName}</p>
          </div>
          <div>
            <span className={fieldLabelClass}>Origen del error</span>
            <p className="mt-0.5 text-ink">{withdrawal.errorOrigin ?? "—"}</p>
          </div>
          {withdrawal.decidedByName && (
            <div>
              <span className={fieldLabelClass}>Decisión</span>
              <p className="mt-0.5 text-ink">
                {withdrawal.decidedByName}
                {withdrawal.decidedAt ? ` · ${formatInstant(withdrawal.decidedAt)}` : ""}
              </p>
            </div>
          )}
        </div>
      </div>

      {withdrawal.lines.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-line bg-white shadow-2xs">
          <div className="flex items-center gap-2 border-b border-line bg-zinc-50/70 px-4 py-2.5">
            <Package className="h-4 w-4 text-faint" />
            <h4 className={sectionTitleClass}>Productos ({withdrawal.lines.length})</h4>
          </div>
          <SummaryTable
            theadClassName="border-b border-line bg-zinc-50/80 text-[10.5px] font-semibold text-subtle"
            tbodyClassName="divide-y divide-line-soft text-zinc-700"
            head={
              <tr>
                <th className="p-3">Producto</th>
                <th className="p-3 text-right">Cantidad</th>
                <th className="p-3 text-right">Retirada</th>
                <th className="p-3 text-right">Precio</th>
                <th className="p-3 text-right">Valor</th>
              </tr>
            }
          >
            {withdrawal.lines.map((line) => (
              <SummaryRow key={line.id}>
                <SummaryCell label="Producto" primary>
                  <p className="font-semibold text-ink">{line.productName}</p>
                  {line.productCode && <span className="font-mono text-[10.5px] text-faint">{line.productCode}</span>}
                </SummaryCell>
                <SummaryCell label="Cantidad" right className="tabular-nums">
                  {formatQuantity(line.quantity)} {line.quantityUnit}
                </SummaryCell>
                <SummaryCell label="Retirada" right className="tabular-nums">
                  {formatQuantity(line.withdrawnQuantity)}
                </SummaryCell>
                <SummaryCell label="Precio" right className="tabular-nums">
                  {formatPrice(line.unitPrice)}
                </SummaryCell>
                <SummaryCell label="Valor" right className="font-semibold tabular-nums">
                  {withdrawal.currency && line.lineValue !== null ? formatAmount(line.lineValue, withdrawal.currency) : "—"}
                </SummaryCell>
              </SummaryRow>
            ))}
          </SummaryTable>
        </div>
      )}

      {withdrawal.decisionNote?.trim() && (
        <div className="rounded-xl border border-line bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-2 border-b border-line-soft pb-2.5">
            <UserCheck className="h-4 w-4 text-faint" />
            <h4 className={sectionTitleClass}>Nota de decisión</h4>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-ink">{withdrawal.decisionNote.trim()}</p>
        </div>
      )}
    </div>
  );
}
