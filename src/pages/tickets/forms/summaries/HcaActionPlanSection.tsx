import { AlertTriangle, Check, CheckCircle2 } from "lucide-react";
import { ActionPlanTableSkeleton } from "../../../../components/ui/Skeleton";
import { formatDay } from "../../../../lib/dates";
import { isPlanItemOverdue, isPlanItemSettled } from "../../../../lib/quality";
import type { ActionPlanItem } from "../../../../types/quality";
import { PlanItemStatusBadge } from "../../../quality/StatusBadges";
import { FormCodeMark, SectionTitle, SummaryCell, SummaryRow, SummarySection, SummaryTable } from "./SummaryParts";

const isOpenOverdue = (item: ActionPlanItem) => isPlanItemOverdue(item) && !isPlanItemSettled(item);

/** Plan de acción de la HCA con el aviso de vencidas o pendientes en la cabecera. */
export function HcaActionPlanSection({ planItems }: { planItems: ActionPlanItem[] | undefined }) {
  return (
    <SummarySection
      headerClassName="gap-2"
      heading={
        <div className="flex items-center gap-2 min-w-0">
          <SectionTitle>
            Plan de acción
            {planItems !== undefined ? ` (${planItems.length})` : ""}
          </SectionTitle>
          <FormCodeMark code="PF-FOR-109" className="shrink-0" />
        </div>
      }
      aside={
        <span className="text-[11px] shrink-0">
          <PlanStatusChip planItems={planItems} />
        </span>
      }
    >
      {planItems === undefined ? (
        <ActionPlanTableSkeleton />
      ) : planItems.length > 0 ? (
        <SummaryTable
          head={
            <tr>
              <th className="p-3 w-[44%]">Acción (qué)</th>
              <th className="p-3">Quién</th>
              <th className="p-3">Cuándo</th>
              <th className="p-3">Estado</th>
            </tr>
          }
        >
          {planItems.map((item) => {
            const hasEvidence = Boolean(item.evidenceNotes?.trim()) || item.attachments.length > 0;
            return (
              <SummaryRow key={item.id}>
                <SummaryCell label="Acción" primary className="align-top">
                  <p className="font-medium text-zinc-900 whitespace-pre-wrap">{item.description}</p>
                  {hasEvidence && (
                    <span className="mt-1 inline-flex items-center gap-1 text-[10.5px] text-zinc-500">
                      <CheckCircle2 className="size-3 text-emerald-600" />
                      Con evidencia registrada
                    </span>
                  )}
                </SummaryCell>
                <SummaryCell label="Quién" className="align-top font-medium text-zinc-800">
                  {item.responsibleName}
                </SummaryCell>
                <SummaryCell label="Cuándo" className="align-top tabular-nums">
                  {formatDay(item.dueDate)}
                </SummaryCell>
                <SummaryCell label="Estado" className="align-top">
                  <PlanItemStatusBadge status={item.status} overdue={isOpenOverdue(item)} />
                </SummaryCell>
              </SummaryRow>
            );
          })}
        </SummaryTable>
      ) : (
        <p className="px-4 py-6 text-xs text-zinc-500">No hay acciones en el plan.</p>
      )}
    </SummarySection>
  );
}

function PlanStatusChip({ planItems }: { planItems: ActionPlanItem[] | undefined }) {
  if (planItems === undefined) return <span className="text-zinc-400">Cargando…</span>;
  const overdue = planItems.filter(isOpenOverdue).length;
  const open = planItems.filter((item) => !isPlanItemSettled(item)).length;

  if (overdue > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200/80 px-2.5 py-0.5 font-semibold text-amber-800">
        <AlertTriangle className="size-3 text-amber-600" />
        {overdue} {overdue === 1 ? "acción vencida" : "acciones vencidas"}
      </span>
    );
  }
  if (open > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2.5 py-0.5 font-medium text-zinc-600">
        {open} pendiente{open === 1 ? "" : "s"}
      </span>
    );
  }
  if (planItems.length > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 font-semibold text-emerald-700">
        <Check className="size-3" strokeWidth={2.5} />
        Plan al día
      </span>
    );
  }
  return <span className="text-zinc-400">Sin acciones</span>;
}
