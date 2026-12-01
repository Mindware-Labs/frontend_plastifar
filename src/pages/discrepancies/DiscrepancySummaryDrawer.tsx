import { discrepanciesApi } from "../../api/discrepancies";
import { EnterpriseSummaryDrawer } from "../../components/app/EnterpriseSummaryDrawer";
import { normalizeDiscrepancyStatus } from "../../lib/discrepancies";
import type { EnterpriseListReturnRecord } from "../../lib/enterpriseListReturn";
import { DiscrepancyExecutiveSummary } from "./DiscrepancyExecutiveSummary";
import { enterpriseFormDashboardPath } from "../../lib/enterpriseFormRoutes";

interface DiscrepancySummaryDrawerProps {
  discrepancyId: number;
  onClose: () => void;
  getReturnSnapshot?: () => Omit<EnterpriseListReturnRecord, "ticketId"> | null;
}

export function DiscrepancySummaryDrawer({
  discrepancyId,
  onClose,
  getReturnSnapshot,
}: DiscrepancySummaryDrawerProps) {
  return (
    <EnterpriseSummaryDrawer
      queryKey={["discrepancies", "summary", discrepancyId]}
      load={() => discrepanciesApi.get(discrepancyId)}
      errorMessage="No se pudo cargar el resumen de la investigación."
      eyebrow="PF-FOR-291 · Discrepancia de carga"
      title={(detail) => (detail ? `Investigación · ${detail.discrepancy.number}` : "Resumen de investigación")}
      description={(detail) =>
        detail
          ? `${detail.discrepancy.clientName ?? "Sin cliente"} · ${normalizeDiscrepancyStatus(detail.discrepancy.status)}`
          : "Cargando datos del formulario…"
      }
      printPath={`/discrepancias/${discrepancyId}?documento=1`}
      fullView={(detail) => ({
        url: enterpriseFormDashboardPath("discrepancy", detail.discrepancy.id, detail.discrepancy.ticketId),
        ticketId: detail.discrepancy.ticketId,
      })}
      onClose={onClose}
      getReturnSnapshot={getReturnSnapshot}
    >
      {(detail) => <DiscrepancyExecutiveSummary discrepancy={detail.discrepancy} />}
    </EnterpriseSummaryDrawer>
  );
}
