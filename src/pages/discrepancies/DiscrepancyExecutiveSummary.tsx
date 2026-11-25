import { Building2, Package } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDay, formatInstant } from "../../lib/dates";
import { NOTIFICATION_ITEM } from "../../lib/discrepancies";
import { formatQuantity } from "../../lib/numbers";
import type { LoadDiscrepancy } from "../../types/discrepancies";
import { SummaryCell, SummaryRow, SummaryTable } from "../tickets/forms/summaries/SummaryParts";
import { DiscrepancyStatusBadge, SecurityFindingBadge } from "./DiscrepancyStatusBadge";

interface DiscrepancyExecutiveSummaryProps {
  discrepancy: LoadDiscrepancy;
}

export function DiscrepancyExecutiveSummary({
  discrepancy,
}: DiscrepancyExecutiveSummaryProps) {
  const kpiLabelClass = "font-heading text-[10px] font-semibold text-faint";
  const sectionTitleClass = "font-heading text-[11px] font-semibold text-zinc-700";
  const fieldLabelClass = "text-[10.5px] font-medium text-faint";

  const securityAnswered = discrepancy.checks.filter(
    (c) => c.itemNumber !== NOTIFICATION_ITEM && c.result !== null,
  ).length;

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-line bg-white p-4.5 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 text-left">
            <div className="flex flex-wrap items-center justify-start gap-2">
              <h3 className="text-base font-bold text-ink">Investigación de discrepancia de carga</h3>
              <DiscrepancyStatusBadge status={discrepancy.status} />
              {discrepancy.hasSecurityFinding && <SecurityFindingBadge />}
            </div>
            <p className="mt-1 text-[11.5px] text-faint">
              Vinculada al ticket{" "}
              <Link
                to={`/tickets/${discrepancy.ticketId}`}
                className="font-mono font-medium text-ink hover:text-brand-red transition-colors"
              >
                #{discrepancy.ticketNumber}
              </Link>
              {discrepancy.ticketSubject ? ` · ${discrepancy.ticketSubject}` : ""}
            </p>
          </div>
          {discrepancy.approvedAt && (
            <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/50 px-3 py-1.5 text-right">
              <span className="block font-heading text-[10px] font-semibold text-emerald-800">Aprobada</span>
              <span className="text-[11px] text-emerald-700">
                {formatInstant(discrepancy.approvedAt)}
                {discrepancy.approvedByName ? ` · ${discrepancy.approvedByName}` : ""}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-line bg-zinc-50/60 p-3.5 shadow-3xs">
          <span className={kpiLabelClass}>Número de investigación</span>
          <p className="mt-1 font-mono text-sm font-bold text-ink">{discrepancy.number}</p>
        </div>
        <div className="rounded-xl border border-line bg-zinc-50/60 p-3.5 shadow-3xs">
          <span className={kpiLabelClass}>Fecha de registro</span>
          <p className="mt-1 text-sm font-semibold text-ink">{formatDay(discrepancy.createdAt.slice(0, 10))}</p>
        </div>
        <div className="rounded-xl border border-line bg-zinc-50/60 p-3.5 shadow-3xs">
          <span className={kpiLabelClass}>Líneas registradas</span>
          <p className="mt-1 text-sm font-bold text-ink">{discrepancy.lines.length}</p>
        </div>
        <div className="rounded-xl border border-line bg-zinc-50/60 p-3.5 shadow-3xs">
          <span className={kpiLabelClass}>Puntos de seguridad</span>
          <p className="mt-1 text-sm font-semibold text-ink">{securityAnswered} / 8</p>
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
            <p className="mt-0.5 font-semibold text-ink">{discrepancy.clientName ?? "—"}</p>
          </div>
          <div>
            <span className={fieldLabelClass}>Realizada por</span>
            <p className="mt-0.5 text-ink">{discrepancy.performedByName ?? "—"}</p>
          </div>
          <div>
            <span className={fieldLabelClass}>Fecha de realización</span>
            <p className="mt-0.5 text-ink">
              {discrepancy.performedAt ? formatInstant(discrepancy.performedAt) : "—"}
            </p>
          </div>
        </div>
        {discrepancy.note?.trim() && (
          <div className="mt-3">
            <span className={fieldLabelClass}>Nota de la investigación</span>
            <p className="mt-1 whitespace-pre-wrap rounded-lg border border-line-soft bg-zinc-50/70 p-3 text-ink">
              {discrepancy.note.trim()}
            </p>
          </div>
        )}
      </div>

      {discrepancy.lines.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-line bg-white shadow-2xs">
          <div className="flex items-center gap-2 border-b border-line bg-zinc-50/70 px-4 py-2.5">
            <Package className="h-4 w-4 text-faint" />
            <h4 className={sectionTitleClass}>Líneas de discrepancia ({discrepancy.lines.length})</h4>
          </div>
          <SummaryTable
            theadClassName="border-b border-line bg-zinc-50/80 text-[10.5px] font-semibold text-subtle"
            tbodyClassName="divide-y divide-line-soft text-zinc-700"
            head={
              <tr>
                <th className="p-3">Producto</th>
                <th className="p-3">Factura</th>
                <th className="p-3 text-right">Sobrante</th>
                <th className="p-3 text-right">Faltante</th>
                <th className="p-3">Despachador</th>
              </tr>
            }
          >
            {discrepancy.lines.map((line) => (
              <SummaryRow key={line.id}>
                <SummaryCell label="Producto" primary>
                  <p className="font-semibold text-ink">{line.productName}</p>
                  {line.productCode && <span className="font-mono text-[10.5px] text-faint">{line.productCode}</span>}
                </SummaryCell>
                <SummaryCell label="Factura">{line.invoiceRef || "—"}</SummaryCell>
                <SummaryCell label="Sobrante" right className="tabular-nums">
                  {formatQuantity(line.surplusQuantity)}
                </SummaryCell>
                <SummaryCell label="Faltante" right className="tabular-nums">
                  {formatQuantity(line.shortageQuantity)}
                </SummaryCell>
                <SummaryCell label="Despachador">{line.dispatcherName || "—"}</SummaryCell>
              </SummaryRow>
            ))}
          </SummaryTable>
        </div>
      )}
    </div>
  );
}
