import { claimsApi } from "../../api/claims";
import { EnterpriseSummaryDrawer } from "../../components/app/EnterpriseSummaryDrawer";
import type { EnterpriseListReturnRecord } from "../../lib/enterpriseListReturn";
import { ClaimExecutiveSummary } from "./ClaimExecutiveSummary";
import { enterpriseFormDashboardPath } from "../../lib/enterpriseFormRoutes";

interface ClaimSummaryDrawerProps {
  claimId: number;
  onClose: () => void;
  getReturnSnapshot?: () => Omit<EnterpriseListReturnRecord, "ticketId"> | null;
}

export function ClaimSummaryDrawer({ claimId, onClose, getReturnSnapshot }: ClaimSummaryDrawerProps) {
  return (
    <EnterpriseSummaryDrawer
      queryKey={["claims", "summary", claimId]}
      load={() => claimsApi.get(claimId)}
      errorMessage="No se pudo cargar el resumen de la reclamación."
      eyebrow="PF-FOR-034 · Reclamación de clientes"
      title={(detail) => (detail ? `Reclamación · ${detail.claim.ticketNumber}` : "Resumen de Reclamación")}
      description={(detail) =>
        detail ? `${detail.claim.clientName} · ${detail.claim.status}` : "Cargando datos del formulario..."
      }
      printPath={`/reclamaciones/${claimId}?documento=1`}
      fullView={(detail) => ({
        url: enterpriseFormDashboardPath("claim", detail.claim.id, detail.claim.ticketId),
        ticketId: detail.claim.ticketId,
      })}
      onClose={onClose}
      getReturnSnapshot={getReturnSnapshot}
    >
      {(detail) => (
        <ClaimExecutiveSummary claim={detail.claim} closureConditions={detail.closureConditions} />
      )}
    </EnterpriseSummaryDrawer>
  );
}
