import { formatDay } from "../../../../lib/dates";
import { formatAmount } from "../../../../lib/numbers";
import { TaskScopeCodeKpi } from "../../../../lib/taskFormPresentation";
import type { MerchandiseWithdrawal } from "../../../../types/withdrawals";
import { WithdrawalStatusBadge } from "../../../withdrawals/WithdrawalStatusBadge";
import { summaryKpiGridClass, type FormScope } from "../formScope";
import { SectionTitle, SummaryCell, SummaryKpi, SummaryRow, SummarySection, SummaryTable } from "./SummaryParts";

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
        <SummaryTable
          head={
            <tr>
              <th className="p-3">Código</th>
              <th className="p-3">Descripción</th>
              <th className="p-3 text-right">Cant.</th>
              <th className="p-3">Unid / Empaque</th>
              <th className="p-3 text-right">P. Unit.</th>
              <th className="p-3 text-right">Valor</th>
              {withdrawn && <th className="p-3 text-right">Retirado</th>}
            </tr>
          }
        >
          {w.lines.map((l) => (
            <SummaryRow key={l.id}>
              <SummaryCell label="Código" className="font-mono text-[11px] font-semibold text-zinc-600">
                {l.productCode}
              </SummaryCell>
              <SummaryCell label="Descripción" primary className="font-semibold text-zinc-900">
                {l.productName}
              </SummaryCell>
              <SummaryCell label="Cantidad" right className="font-medium tabular-nums">
                {l.quantity} <span className="text-zinc-500">{l.quantityUnit}</span>
              </SummaryCell>
              <SummaryCell label="Unid / Empaque" className="font-mono text-[11px] text-zinc-600">
                {l.packDetail || "—"}
              </SummaryCell>
              <SummaryCell label="P. Unit." right className="tabular-nums">
                {l.unitPrice !== null ? formatAmount(l.unitPrice, currency) : "—"}
              </SummaryCell>
              <SummaryCell label="Valor" right className="font-semibold tabular-nums text-zinc-900">
                {l.lineValue !== null ? formatAmount(l.lineValue, currency) : "—"}
              </SummaryCell>
              {withdrawn && (
                <SummaryCell label="Retirado" right className="tabular-nums">
                  {l.withdrawnQuantity !== null ? `${l.withdrawnQuantity} ${l.quantityUnit}` : "—"}
                </SummaryCell>
              )}
            </SummaryRow>
          ))}
        </SummaryTable>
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
