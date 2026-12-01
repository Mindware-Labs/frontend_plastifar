import {
  Building2,
  CheckCircle2,
  ClipboardList,
  Images,
  Layers,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { HcaEvidenceGallery } from "../../components/quality/HcaEvidenceGallery";
import { formatDay } from "../../lib/dates";
import { isHcaOverdue, isPlanItemOverdue } from "../../lib/quality";
import type { ActionPlanItem, CorrectiveActionSheet } from "../../types/quality";
import { SummaryCell, SummaryRow, SummaryTable } from "../tickets/forms/summaries/SummaryParts";
import { HcaStatusBadge, PlanItemStatusBadge } from "./StatusBadges";

interface HcaExecutiveSummaryProps {
  sheet: CorrectiveActionSheet;
  planItems?: ActionPlanItem[];
}

export function HcaExecutiveSummary({
  sheet,
  planItems = [],
}: HcaExecutiveSummaryProps) {
  const kpiLabelClass = "font-heading text-[10px] font-semibold text-faint uppercase tracking-wider";
  const sectionTitleClass = "font-heading text-[11px] font-semibold text-zinc-700 uppercase tracking-wider";
  const fieldLabelClass = "text-[10.5px] font-medium text-faint";

  return (
    <div className="space-y-4 text-xs">
      {/* 1. Header Card */}
      <div className="rounded-xl border border-line bg-white p-4.5 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 text-left">
            <div className="flex flex-wrap items-center justify-start gap-2">
              <h3 className="text-base font-bold text-ink">Hecho, Causa y Acción (HCA)</h3>



              <HcaStatusBadge status={sheet.status} overdue={isHcaOverdue(sheet)} />
            </div>
            <p className="mt-1.5 text-[11.5px] text-faint">
              Formulario oficial de no conformidad y acción correctiva (PF-FOR-109)
              {sheet.ticketId && (
                <>
                  {" "}· Vinculado al ticket{" "}
                  <Link
                    to="/tickets"
                    className="font-mono font-medium text-ink hover:text-brand-red transition-colors"
                  >
                    {sheet.ticketNumber}
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* 2. KPI Tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-line bg-zinc-50/60 p-3.5 shadow-3xs">
          <span className={kpiLabelClass}>Código HCA</span>
          <p className="mt-1 font-mono text-sm font-bold text-ink">{sheet.number}</p>
        </div>
        <div className="rounded-xl border border-line bg-zinc-50/60 p-3.5 shadow-3xs">
          <span className={kpiLabelClass}>Fecha Registro</span>
          <p className="mt-1 text-sm font-semibold text-ink">{formatDay(sheet.detectedAt.slice(0, 10))}</p>
        </div>
        <div className="rounded-xl border border-line bg-zinc-50/60 p-3.5 shadow-3xs">
          <span className={kpiLabelClass}>Línea</span>
          <p className="mt-1 text-sm font-semibold text-ink truncate" title={sheet.productLineName}>
            {sheet.productLineName}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-zinc-50/60 p-3.5 shadow-3xs">
          <span className={kpiLabelClass}>Acciones Plan</span>
          <p className="mt-1 text-sm font-bold text-ink">{planItems.length}</p>
        </div>
      </div>

      {/* 3. Contexto Operativo */}
      <div className="rounded-xl border border-line bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-2 border-b border-line-soft pb-2.5">
          <Building2 className="h-4 w-4 text-faint" />
          <h4 className={sectionTitleClass}>Contexto Operativo</h4>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className={fieldLabelClass}>Cliente</span>
            <p className="mt-0.5 font-semibold text-ink">{sheet.clientName}</p>
          </div>
          <div>
            <span className={fieldLabelClass}>Línea de Producto</span>
            <p className="mt-0.5 font-medium text-ink">{sheet.productLineName}</p>
          </div>
          <div>
            <span className={fieldLabelClass}>Producto Concreto</span>
            <p className="mt-0.5 font-medium text-ink">
              {sheet.productName
                ? `${sheet.productName}${sheet.productCode ? ` (${sheet.productCode})` : ""}`
                : "No especificado"}
            </p>
          </div>
          <div>
            <span className={fieldLabelClass}>Planta</span>
            <p className="mt-0.5 font-medium text-ink">{sheet.plantName || "No especificada"}</p>
          </div>
          <div>
            <span className={fieldLabelClass}>Responsable de la HCA</span>
            <p className="mt-0.5 font-medium text-ink">{sheet.responsibleName}</p>
          </div>
          <div>
            <span className={fieldLabelClass}>Elaborado por</span>
            <p className="mt-0.5 font-medium text-ink">{sheet.createdByName || "—"}</p>
          </div>
        </div>
      </div>

      {/* 4. Hecho & Acción Inmediata */}
      <div className="rounded-xl border border-line bg-white p-4 shadow-2xs space-y-3">
        <div>
          <div className="flex items-center gap-2 border-b border-line-soft pb-2">
            <ClipboardList className="h-4 w-4 text-faint" />
            <h4 className={sectionTitleClass}>Hecho (No Conformidad)</h4>
          </div>
          <p className="mt-2 text-ink leading-relaxed whitespace-pre-line bg-zinc-50 border border-line rounded-lg p-3">
            {sheet.description}
          </p>
        </div>

        {sheet.immediateAction && (
          <div>
            <span className={fieldLabelClass}>Acción Inmediata de Contención</span>
            <p className="mt-1 text-zinc-700 leading-relaxed bg-zinc-50 border border-line rounded-lg p-2.5">
              {sheet.immediateAction}
            </p>
          </div>
        )}
      </div>

      {/* 5. Causas Raíz */}
      {sheet.causes.length > 0 && (
        <div className="rounded-xl border border-line bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-2 border-b border-line-soft pb-2.5 mb-2.5">
            <Layers className="h-4 w-4 text-faint" />
            <h4 className={sectionTitleClass}>Causas Raíz Identificadas ({sheet.causes.length})</h4>
          </div>
          <div className="space-y-1.5">
            {sheet.causes.map((c, i) => (
              <div key={c.id} className="flex items-start gap-2.5 p-2 rounded-lg bg-zinc-50 border border-line-soft">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-zinc-200 font-mono text-[10px] font-bold text-zinc-700">
                  {i + 1}
                </span>
                <span className="text-ink leading-tight">{c.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. Plan de Acción */}
      {planItems.length > 0 && (
        <div className="rounded-xl border border-line bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-2 border-b border-line-soft pb-2.5 mb-2.5">
            <ShieldCheck className="h-4 w-4 text-faint" />
            <h4 className={sectionTitleClass}>Plan de Acción ({planItems.length})</h4>
          </div>
          <div className="overflow-hidden rounded-lg border border-line">
            <SummaryTable
              tableClassName="text-[11.5px] border-collapse"
              theadClassName="bg-zinc-50/80 border-b border-line text-faint uppercase text-[10px] font-semibold"
              tbodyClassName="divide-y divide-line-soft"
              head={
                <tr>
                  <th className="py-2 px-2.5">Acción</th>
                  <th className="py-2 px-2.5">Responsable</th>
                  <th className="py-2 px-2.5">Fecha</th>
                  <th className="py-2 px-2.5">Estado</th>
                </tr>
              }
            >
              {planItems.map((item) => (
                <SummaryRow key={item.id}>
                  <SummaryCell
                    label="Acción"
                    primary
                    className="py-2 px-2.5 font-medium text-ink max-w-[220px] truncate max-sm:max-w-none max-sm:overflow-visible max-sm:whitespace-normal"
                  >
                    {item.description}
                  </SummaryCell>
                  <SummaryCell
                    label="Responsable"
                    className="py-2 px-2.5 text-subtle truncate max-w-[130px] max-sm:max-w-none max-sm:whitespace-normal"
                  >
                    {item.responsibleName}
                  </SummaryCell>
                  <SummaryCell label="Fecha" className="py-2 px-2.5 whitespace-nowrap tabular-nums text-subtle">
                    {formatDay(item.dueDate)}
                  </SummaryCell>
                  <SummaryCell label="Estado" className="py-2 px-2.5">
                    <PlanItemStatusBadge status={item.status} overdue={isPlanItemOverdue(item)} />
                  </SummaryCell>
                </SummaryRow>
              ))}
            </SummaryTable>
          </div>
        </div>
      )}

      {planItems.some((item) => item.attachments.length > 0) && (
        <div className="rounded-xl border border-line bg-white p-4 shadow-2xs">
          <div className="flex items-center gap-2 border-b border-line-soft pb-2.5 mb-3">
            <Images className="h-4 w-4 text-faint" />
            <h4 className={sectionTitleClass}>Evidencias</h4>
          </div>
          <HcaEvidenceGallery planItems={planItems} />
        </div>
      )}

      {/* 7. Eficacia y Comentarios */}
      {(sheet.effectivenessNotes || sheet.comments) && (
        <div className="rounded-xl border border-line bg-white p-4 shadow-2xs space-y-3">
          {sheet.effectivenessNotes && (
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-emerald-900 mb-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>
                  Verificación de Eficacia
                  {sheet.effectivenessCheckAt ? ` (${formatDay(sheet.effectivenessCheckAt.slice(0, 10))})` : ""}
                </span>
              </div>
              <p className="text-zinc-700 bg-zinc-50 border border-line-soft rounded-lg p-2.5 text-[11.5px] leading-relaxed">
                {sheet.effectivenessNotes}
              </p>
            </div>
          )}

          {sheet.comments && (
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-zinc-700 mb-1">
                <MessageSquare className="h-3.5 w-3.5 text-faint" />
                <span>Comentarios</span>
              </div>
              <p className="text-zinc-700 bg-zinc-50 border border-line-soft rounded-lg p-2.5 text-[11.5px] leading-relaxed">
                {sheet.comments}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
