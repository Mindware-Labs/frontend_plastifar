import { qualityApi } from "../../api/quality";
import { EnterpriseSummaryDrawer } from "../../components/app/EnterpriseSummaryDrawer";
import type { EnterpriseListReturnRecord } from "../../lib/enterpriseListReturn";
import { normalizeHcaStatus } from "../../lib/quality";
import { HcaExecutiveSummary } from "./HcaExecutiveSummary";
import { enterpriseFormDashboardPath } from "../../lib/enterpriseFormRoutes";

interface HcaSummaryDrawerProps {
  sheetId: number;
  onClose: () => void;
  getReturnSnapshot?: () => Omit<EnterpriseListReturnRecord, "ticketId"> | null;
}

export function HcaSummaryDrawer({ sheetId, onClose, getReturnSnapshot }: HcaSummaryDrawerProps) {
  return (
    <EnterpriseSummaryDrawer
      queryKey={["hca", "summary", sheetId]}
      load={() => qualityApi.sheets.get(sheetId)}
      errorMessage="No se pudo cargar el resumen de la HCA."
      eyebrow="PF-FOR-109 · Hecho, Causa y Acción"
      title={(detail) => (detail ? `HCA · ${detail.sheet.number}` : "Resumen de HCA")}
      description={(detail) =>
        detail
          ? `${detail.sheet.clientName} · ${normalizeHcaStatus(detail.sheet.status)}`
          : "Cargando datos de la acción correctiva..."
      }
      printPath={`/calidad/hca/${sheetId}?documento=1`}
      // Una HCA sin ticket se abre en su propia ficha.
      fullView={(detail) =>
        detail.sheet.ticketId != null
          ? {
              url: enterpriseFormDashboardPath("sheet", detail.sheet.id, detail.sheet.ticketId),
              ticketId: detail.sheet.ticketId,
            }
          : { url: `/calidad/hca/${sheetId}`, ticketId: null }
      }
      onClose={onClose}
      getReturnSnapshot={getReturnSnapshot}
    >
      {(detail) => <HcaExecutiveSummary sheet={detail.sheet} planItems={detail.planItems} />}
    </EnterpriseSummaryDrawer>
  );
}
