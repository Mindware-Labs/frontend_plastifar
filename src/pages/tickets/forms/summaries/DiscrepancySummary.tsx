import { AlertTriangle, Check, MinusCircle, PlusCircle, ShieldCheck } from "lucide-react";
import { formatDay } from "../../../../lib/dates";
import { TaskScopeCodeKpi } from "../../../../lib/taskFormPresentation";
import type { DiscrepancyDetail, LoadDiscrepancy } from "../../../../types/discrepancies";
import { summaryKpiGridClass, type FormScope } from "../formScope";
import { FormCodeMark, SectionTitle, SUMMARY_THEAD_CLASS, SummaryKpi, SummarySection, SummaryTextCard } from "./SummaryParts";

interface DiscrepancySummaryProps {
  detail: DiscrepancyDetail;
  scope: Pick<FormScope, "kind" | "taskCode">;
}

/** Resumen de la discrepancia PF-FOR-291: cifras, nota, líneas y chequeo de seguridad de 9 puntos. */
export function DiscrepancySummary({ detail, scope }: DiscrepancySummaryProps) {
  const d = detail.discrepancy;

  return (
    <div className="space-y-4">
      <div className={summaryKpiGridClass(scope.kind)}>
        <SummaryKpi label="No. Investigación">
          <p className="mt-1 font-mono text-sm font-bold text-zinc-900">{d.number}</p>
          <span className="text-[10.5px] text-zinc-500">Formato oficial PF-FOR-291</span>
        </SummaryKpi>

        {scope.kind === "task" ? <TaskScopeCodeKpi taskNumber={scope.taskCode} /> : null}

        <SummaryKpi label="Fecha de Registro">
          <p className="mt-1 text-sm font-semibold text-zinc-900">{formatDay(d.createdAt)}</p>
          <span className="text-[10.5px] text-zinc-500">Registrado por {d.createdByName || "Sistema"}</span>
        </SummaryKpi>

        <SummaryKpi label="Investigador / Despacho">
          <p className="mt-1 text-sm font-semibold text-zinc-900 truncate">{d.performedByName || "En investigación"}</p>
          <span className="text-[10.5px] text-zinc-500">
            {d.performedAt ? `Completada ${formatDay(d.performedAt)}` : "En curso"}
          </span>
        </SummaryKpi>

        <SummaryKpi label="Dictamen & Aprobación">
          <p className="mt-1 text-sm font-semibold text-zinc-900 truncate">{d.approvedByName || "Pendiente"}</p>
          <span className="text-[10.5px] text-zinc-500">
            {d.approvedAt ? `Aprobada ${formatDay(d.approvedAt)}` : "Sin aprobación"}
          </span>
        </SummaryKpi>
      </div>

      {d.note && <SummaryTextCard title="Nota Operativa / Causa Investigada">{d.note}</SummaryTextCard>}

      <DiscrepancyLinesSection lines={d.lines} />
      <SecurityChecklistSection checks={d.checks || []} />
    </div>
  );
}

function DiscrepancyLinesSection({ lines }: { lines: LoadDiscrepancy["lines"] }) {
  return (
    <SummarySection
      heading={<SectionTitle>Líneas en Discrepancia ({lines.length})</SectionTitle>}
      aside={<span className="text-[11px] text-zinc-500">Detalle de producto y balance de despacho</span>}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className={SUMMARY_THEAD_CLASS}>
            <tr>
              <th className="p-3">Factura</th>
              <th className="p-3">Producto</th>
              <th className="p-3">Problemática</th>
              <th className="p-3">Despachador</th>
              <th className="p-3">Apta N/C</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 text-zinc-700">
            {lines.map((line) => (
              <tr key={line.id} className="hover:bg-zinc-50/50 transition-colors">
                <td className="p-3 font-mono font-medium text-zinc-800">{line.invoiceRef}</td>
                <td className="p-3">
                  <p className="font-semibold text-zinc-900">{line.productName}</p>
                  {line.productCode && <span className="font-mono text-[10.5px] text-zinc-400">{line.productCode}</span>}
                </td>
                <td className="p-3">
                  {line.shortageQuantity > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 border border-rose-200/80 px-2.5 py-0.5 text-xs font-semibold text-brand-red">
                      <MinusCircle className="size-3" />
                      Faltante: {line.shortageQuantity} und
                    </span>
                  ) : line.surplusQuantity > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      <PlusCircle className="size-3" />
                      Sobrante: {line.surplusQuantity} und
                    </span>
                  ) : (
                    <span className="text-zinc-400 text-xs">Sin diferencia</span>
                  )}
                </td>
                <td className="p-3 text-zinc-700">
                  <p className="font-medium text-zinc-800">{line.dispatcherName}</p>
                  {line.supervisorName && <span className="text-[10.5px] text-zinc-400">Sup: {line.supervisorName}</span>}
                </td>
                <td className="p-3">
                  {line.qualifiesForCreditNote === true ? (
                    <span className="inline-flex items-center rounded-md bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 text-[10.5px] font-bold uppercase text-emerald-700">
                      Apta N/C
                    </span>
                  ) : line.qualifiesForCreditNote === false ? (
                    <span className="inline-flex items-center rounded-md bg-zinc-100 px-2 py-0.5 text-[10.5px] text-zinc-600">
                      No apta
                    </span>
                  ) : (
                    <span className="text-zinc-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SummarySection>
  );
}

function SecurityChecklistSection({ checks }: { checks: NonNullable<LoadDiscrepancy["checks"]> }) {
  const positiveCount = checks.filter((c) => c.result === "Positivo").length;

  return (
    <SummarySection
      heading={
        <div className="flex items-center gap-2">
          <SectionTitle>Protocolo de Chequeo de Seguridad (9 Puntos)</SectionTitle>
          <FormCodeMark code="PF-FOR-291" />
        </div>
      }
      aside={
        <span className="text-[11px]">
          {positiveCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 font-semibold text-amber-800">
              <AlertTriangle className="size-3 text-amber-600" />
              {positiveCount} {positiveCount === 1 ? "hallazgo reportado" : "hallazgos reportados"}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2.5 py-0.5 font-medium text-zinc-600">
              <ShieldCheck className="size-3 text-emerald-600" />
              9/9 conformes
            </span>
          )}
        </span>
      }
    >
      <div className="divide-y divide-zinc-100">
        {checks.map((chk) => {
          const isPositive = chk.result === "Positivo";
          const isEvaluated = chk.result !== null && chk.result !== undefined;
          return (
            <div
              key={chk.itemNumber}
              className={`px-4 py-3 flex items-start justify-between gap-3 text-xs transition-colors ${
                isPositive ? "bg-amber-50/50" : "hover:bg-zinc-50/50"
              }`}
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <span
                  className={`flex size-5 shrink-0 items-center justify-center rounded font-mono text-[10px] font-bold ${
                    isPositive ? "bg-amber-100 text-amber-900" : "bg-zinc-100 text-zinc-600"
                  }`}
                >
                  {String(chk.itemNumber).padStart(2, "0")}
                </span>
                <p className="text-xs text-zinc-700 leading-relaxed">{chk.text}</p>
              </div>
              <div className="shrink-0">
                {isPositive ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                    <AlertTriangle className="size-3 text-amber-600" />
                    Positivo
                  </span>
                ) : isEvaluated ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700">
                    <Check className="size-3 text-emerald-600" strokeWidth={2.5} />
                    Negativo
                  </span>
                ) : (
                  <span className="text-[11px] text-zinc-400">Sin evaluar</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </SummarySection>
  );
}
