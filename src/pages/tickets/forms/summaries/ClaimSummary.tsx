import { formatDay } from "../../../../lib/dates";
import { formatAmount } from "../../../../lib/numbers";
import type { CustomerClaim } from "../../../../types/claims";
import { ClaimStatusBadge } from "../../../claims/ClaimStatusBadge";
import type { FormScope } from "../formScope";
import { SectionTitle, SUMMARY_THEAD_CLASS, SummaryKpi, SummarySection, SummaryTextCard } from "./SummaryParts";

/** Resumen de la reclamación PF-FOR-034: cifras, textos libres y productos reclamados. */
export function ClaimSummary({ claim: c, scope }: { claim: CustomerClaim; scope: Pick<FormScope, "kind" | "code"> }) {
  const reasonLabel = c.reasonOther ? `${c.reason} (${c.reasonOther})` : c.reason;
  const isTask = scope.kind === "task";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SummaryKpi label={isTask ? "Código tarea" : "Código ticket"}>
          <p className="mt-1 font-mono text-sm font-bold text-zinc-900">{isTask ? scope.code : c.ticketNumber}</p>
          <span className="text-[10.5px] text-zinc-500">Formato oficial PF-FOR-034</span>
        </SummaryKpi>

        <SummaryKpi label="Fecha del caso">
          <p className="mt-1 text-sm font-semibold text-zinc-900">{formatDay(c.claimDate)}</p>
          <span className="text-[10.5px] text-zinc-500 truncate block" title={reasonLabel}>
            Motivo: {reasonLabel}
          </span>
        </SummaryKpi>

        <SummaryKpi label="Recepción">
          <p className="mt-1 truncate text-sm font-semibold text-zinc-900">{c.receivedByName}</p>
          <span className="text-[10.5px] text-zinc-500">Recibida {formatDay(c.receivedAt)}</span>
        </SummaryKpi>

        <SummaryKpi label="Monto & estado">
          <p className="mt-1 text-sm font-semibold tabular-nums text-zinc-900">
            {c.currency ? formatAmount(c.totalAmount, c.currency) : c.totalAmount}
          </p>
          <span className="text-[10.5px] text-zinc-500 inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
            {c.invoiceRef ? `Factura ${c.invoiceRef}` : "Sin factura"}
            <ClaimStatusBadge status={c.status} />
          </span>
        </SummaryKpi>
      </div>

      {c.description?.trim() && <SummaryTextCard title="Descripción de la reclamación">{c.description}</SummaryTextCard>}
      {c.comments?.trim() && <SummaryTextCard title="Comentarios">{c.comments.trim()}</SummaryTextCard>}

      <SummarySection
        heading={<SectionTitle>Productos reclamados ({c.lines.length})</SectionTitle>}
        aside={<span className="text-[11px] text-zinc-500">Cantidades y montos por línea</span>}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className={SUMMARY_THEAD_CLASS}>
              <tr>
                <th className="p-3">Producto</th>
                <th className="p-3 text-right">Facturado</th>
                <th className="p-3 text-right">Recibido</th>
                <th className="p-3 text-right">Defectuoso</th>
                <th className="p-3 text-right">P. unitario</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-zinc-700">
              {c.lines.map((l) => (
                <tr key={l.id} className="transition-colors hover:bg-zinc-50/50">
                  <td className="p-3">
                    <p className="font-semibold text-zinc-900">{l.productName}</p>
                    {l.productCode && <span className="font-mono text-[10.5px] text-zinc-400">{l.productCode}</span>}
                  </td>
                  <td className="p-3 text-right tabular-nums">{l.invoicedQuantity ?? "—"}</td>
                  <td className="p-3 text-right tabular-nums">{l.receivedQuantity ?? "—"}</td>
                  <td className="p-3 text-right">
                    {l.defectiveQuantity != null && l.defectiveQuantity > 0 ? (
                      <span className="inline-flex items-center rounded-md border border-rose-200/80 bg-rose-50 px-2 py-0.5 text-xs font-semibold text-brand-red tabular-nums">
                        {l.defectiveQuantity}
                      </span>
                    ) : (
                      <span className="text-zinc-400">—</span>
                    )}
                  </td>
                  <td className="p-3 text-right tabular-nums">
                    {l.unitPrice !== null ? formatAmount(l.unitPrice, c.currency ?? "DOP") : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SummarySection>
    </div>
  );
}
