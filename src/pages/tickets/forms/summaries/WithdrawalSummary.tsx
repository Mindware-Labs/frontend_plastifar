import { formatDay } from "../../../../lib/dates";
import { formatAmount } from "../../../../lib/numbers";
import { TaskScopeCodeKpi } from "../../../../lib/taskFormPresentation";
import type { MerchandiseWithdrawal } from "../../../../types/withdrawals";
import { WithdrawalStatusBadge } from "../../../withdrawals/WithdrawalStatusBadge";
import { summaryKpiGridClass, type FormScope } from "../formScope";
import { SectionTitle, SUMMARY_THEAD_CLASS, SummaryKpi, SummarySection } from "./SummaryParts";

interface WithdrawalSummaryProps {
  withdrawal: MerchandiseWithdrawal;
  scope: Pick<FormScope, "kind" | "taskCode">;
}

/** Resumen de la solicitud de retiro PF-FOR-068: cifras, renglones y firmas. */
export function WithdrawalSummary({ withdrawal: w, scope }: WithdrawalSummaryProps) {
  const currency = w.currency ?? "DOP";
  const withdrawn = w.status === "Retirado";

  return (
    <div className="space-y-4">
      <div className={summaryKpiGridClass(scope.kind)}>
        <SummaryKpi label="No. Solicitud">
          <p className="mt-1 font-mono text-sm font-bold text-zinc-900">{w.number}</p>
          <span className="text-[10.5px] text-zinc-500">Formato oficial PF-FOR-068</span>
        </SummaryKpi>

        {scope.kind === "task" ? <TaskScopeCodeKpi taskNumber={scope.taskCode} /> : null}

        <SummaryKpi label="Fecha & motivo">
          <p className="mt-1 text-sm font-semibold text-zinc-900">{formatDay(w.requestDate)}</p>
          <span className="text-[10.5px] text-zinc-500 block truncate" title={w.reason}>
            {w.reason}
          </span>
        </SummaryKpi>

        <SummaryKpi label="Registrado por & origen">
          <p className="mt-1 truncate text-sm font-semibold text-zinc-900">{w.requestedByName}</p>
          <span className="text-[10.5px] text-zinc-500">Origen: {w.errorOrigin ?? "Sin especificar"}</span>
        </SummaryKpi>

        <SummaryKpi label="Valor total & estado">
          <p className="mt-1 text-sm font-semibold tabular-nums text-zinc-900">
            {w.currency ? formatAmount(w.totalValue, w.currency) : w.totalValue}
          </p>
          <span className="mt-0.5 inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-zinc-500">
            <WithdrawalStatusBadge status={w.status} />
          </span>
        </SummaryKpi>
      </div>

      <SummarySection
        shadow={false}
        heading={<SectionTitle>Productos a retirar ({w.lines.length})</SectionTitle>}
        aside={<span className="text-[11px] text-zinc-500">Renglones de la solicitud PF-FOR-068</span>}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className={SUMMARY_THEAD_CLASS}>
              <tr>
                <th className="p-3">Código</th>
                <th className="p-3">Descripción</th>
                <th className="p-3 text-right">Cant.</th>
                <th className="p-3">Unid / Empaque</th>
                <th className="p-3 text-right">P. Unit.</th>
                <th className="p-3 text-right">Valor</th>
                {withdrawn && <th className="p-3 text-right">Retirado</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-zinc-700">
              {w.lines.map((l) => (
                <tr key={l.id} className="transition-colors hover:bg-zinc-50/50">
                  <td className="p-3 font-mono text-[11px] font-semibold text-zinc-600">{l.productCode}</td>
                  <td className="p-3 font-semibold text-zinc-900">{l.productName}</td>
                  <td className="p-3 text-right font-medium tabular-nums">
                    {l.quantity} <span className="text-zinc-500">{l.quantityUnit}</span>
                  </td>
                  <td className="p-3 font-mono text-[11px] text-zinc-600">{l.packDetail || "—"}</td>
                  <td className="p-3 text-right tabular-nums">
                    {l.unitPrice !== null ? formatAmount(l.unitPrice, currency) : "—"}
                  </td>
                  <td className="p-3 text-right font-semibold tabular-nums text-zinc-900">
                    {l.lineValue !== null ? formatAmount(l.lineValue, currency) : "—"}
                  </td>
                  {withdrawn && (
                    <td className="p-3 text-right tabular-nums">
                      {l.withdrawnQuantity !== null ? `${l.withdrawnQuantity} ${l.quantityUnit}` : "—"}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SummarySection>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SignatureCard label="Firma Autor / Registrado por" value={w.requestedByName || "—"} />
        <SignatureCard label="Firma Almacén" value={w.warehouseStaffName || "Pendiente de retiro"} />
        <SignatureCard label="Firma Cliente" value={w.customerSignerName || "Pendiente de retiro"} />
      </div>
    </div>
  );
}

function SignatureCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-3.5">
      <span className="font-heading text-[10px] font-bold uppercase tracking-wider text-zinc-400">{label}</span>
      <p className="mt-1 text-xs font-semibold text-zinc-900">{value}</p>
    </div>
  );
}
