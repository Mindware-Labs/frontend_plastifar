import { withdrawalsApi } from "../../api/withdrawals";
import { EnterpriseSummaryDrawer } from "../../components/app/EnterpriseSummaryDrawer";
import type { EnterpriseListReturnRecord } from "../../lib/enterpriseListReturn";
import { normalizeWithdrawalStatus } from "../../lib/withdrawals";
import { WithdrawalExecutiveSummary } from "./WithdrawalExecutiveSummary";
import { enterpriseFormDashboardPath } from "../../lib/enterpriseFormRoutes";

interface WithdrawalSummaryDrawerProps {
  withdrawalId: number;
  onClose: () => void;
  getReturnSnapshot?: () => Omit<EnterpriseListReturnRecord, "ticketId"> | null;
}

export function WithdrawalSummaryDrawer({ withdrawalId, onClose, getReturnSnapshot }: WithdrawalSummaryDrawerProps) {
  return (
    <EnterpriseSummaryDrawer
      queryKey={["withdrawals", "summary", withdrawalId]}
      load={() => withdrawalsApi.get(withdrawalId)}
      errorMessage="No se pudo cargar el resumen de la solicitud."
      eyebrow="PF-FOR-068 · Retiro de mercancía"
      title={(detail) => (detail ? `Retiro · ${detail.withdrawal.number}` : "Resumen de solicitud")}
      description={(detail) =>
        detail
          ? `${detail.withdrawal.clientName} · ${normalizeWithdrawalStatus(detail.withdrawal.status)}`
          : "Cargando datos del formulario…"
      }
      printPath={`/retiros/${withdrawalId}?documento=1`}
      fullView={(detail) => ({
        url: enterpriseFormDashboardPath("withdrawal", detail.withdrawal.id, detail.withdrawal.ticketId),
        ticketId: detail.withdrawal.ticketId,
      })}
      onClose={onClose}
      getReturnSnapshot={getReturnSnapshot}
    >
      {(detail) => <WithdrawalExecutiveSummary withdrawal={detail.withdrawal} />}
    </EnterpriseSummaryDrawer>
  );
}
