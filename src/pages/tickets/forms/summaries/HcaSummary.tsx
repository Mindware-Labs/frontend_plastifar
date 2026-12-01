import { HcaEvidenceGallery } from "../../../../components/quality/HcaEvidenceGallery";
import { formatDay } from "../../../../lib/dates";
import { buildHcaHechoText, hcaProductLabel } from "../../../../lib/hcaForm109";
import { TaskScopeCodeKpi } from "../../../../lib/taskFormPresentation";
import type { ActionPlanItem, CorrectiveActionSheet } from "../../../../types/quality";
import { HcaStatusBadge } from "../../../quality/StatusBadges";
import { summaryKpiGridClass, type FormScope } from "../formScope";
import { HcaActionPlanSection } from "./HcaActionPlanSection";
import { HcaParticipantsSection } from "./HcaParticipantsSection";
import { FormCodeMark, SectionTitle, SummaryKpi, SummarySection, SummaryTextCard } from "./SummaryParts";

interface HcaSummaryProps {
  sheet: CorrectiveActionSheet;
  /** undefined mientras el plan de acción se carga. */
  planItems: ActionPlanItem[] | undefined;
  scope: Pick<FormScope, "kind" | "taskCode">;
}

/** Resumen de la hoja HCA PF-FOR-109: cifras, hecho, causas, plan de acción y participantes. */
export function HcaSummary({ sheet: s, planItems, scope }: HcaSummaryProps) {
  const causes = [...(s.causes ?? [])].sort((a, b) => a.position - b.position);
  const participants = s.participants ?? [];
  const productLabel = hcaProductLabel(s);

  return (
    <div className="space-y-4">
      <div className={summaryKpiGridClass(scope.kind)}>
        <SummaryKpi label="No. HCA">
          <p className="mt-1 font-mono text-sm font-bold text-zinc-900">{s.number}</p>
          <span className="text-[10.5px] text-zinc-500">Formato oficial PF-FOR-109</span>
        </SummaryKpi>

        {scope.kind === "task" ? <TaskScopeCodeKpi taskNumber={scope.taskCode} /> : null}

        <SummaryKpi label="Fecha de registro">
          <p className="mt-1 text-sm font-semibold text-zinc-900">{formatDay(s.detectedAt)}</p>
          <span className="text-[10.5px] text-zinc-500">Elaborado por {s.createdByName || "—"}</span>
        </SummaryKpi>

        <SummaryKpi label="Responsable HCA">
          <p className="mt-1 text-sm font-semibold text-zinc-900 truncate">{s.responsibleName}</p>
          <span className="text-[10.5px] text-zinc-500">Cierre comprometido {formatDay(s.dueDate)}</span>
        </SummaryKpi>

        <SummaryKpi label="Producto & estado">
          <p className="mt-1 text-sm font-semibold text-zinc-900 truncate" title={productLabel}>
            {productLabel}
          </p>
          <span className="text-[10.5px] text-zinc-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            {s.plantName ? `Planta ${s.plantName}` : "Sin planta"}
            <span className="inline-flex">
              <HcaStatusBadge status={s.status} />
            </span>
          </span>
        </SummaryKpi>
      </div>

      <SummaryTextCard title="Hecho / no conformidad">{buildHcaHechoText(s)}</SummaryTextCard>
      {s.comments?.trim() && <SummaryTextCard title="Comentarios de cierre">{s.comments.trim()}</SummaryTextCard>}

      {causes.length > 0 && (
        <SummarySection
          heading={<SectionTitle>Causas identificadas ({causes.length})</SectionTitle>}
          aside={<FormCodeMark code="PF-FOR-109" />}
        >
          <div className="divide-y divide-zinc-100">
            {causes.map((cause, index) => (
              <div key={cause.id} className="px-4 py-3 flex items-start gap-3 text-xs hover:bg-zinc-50/50 transition-colors">
                <span className="flex size-5 shrink-0 items-center justify-center rounded bg-zinc-100 font-mono text-[10px] font-bold text-zinc-600">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="text-xs text-zinc-700 leading-relaxed">{cause.description}</p>
              </div>
            ))}
          </div>
        </SummarySection>
      )}

      <HcaActionPlanSection planItems={planItems} />
      {planItems?.some((item) => item.attachments.length > 0) && (
        <SummarySection heading={<SectionTitle>Evidencias</SectionTitle>} aside={<FormCodeMark code="PF-FOR-109" />}>
          <div className="p-4">
            <HcaEvidenceGallery planItems={planItems} />
          </div>
        </SummarySection>
      )}
      {participants.length > 0 && <HcaParticipantsSection participants={participants} />}
    </div>
  );
}
