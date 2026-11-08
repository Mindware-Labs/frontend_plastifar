import { usePermissions } from "../../../hooks/usePermissions";
import type { EnterpriseFormPickerKey } from "../../../lib/enterpriseFormDrafts";

export interface FormReadPermissions {
  claims: boolean;
  withdrawals: boolean;
  discrepancies: boolean;
  quality: boolean;
}

/** Lectura por módulo y escritura por formato; reclamaciones se acotan al departamento del ticket. */
export function useFormPermissions(departmentId: number | null | undefined) {
  const { can } = usePermissions();
  const dept = departmentId ?? undefined;
  const read: FormReadPermissions = {
    claims: can("claims.read", dept),
    withdrawals: can("withdrawals.read"),
    discrepancies: can("discrepancies.read"),
    quality: can("quality.read"),
  };
  const write: Record<EnterpriseFormPickerKey, boolean> = {
    Reclamacion: can("claims.write", dept),
    RetiroMercancia: can("withdrawals.write"),
    DiscrepanciaCarga: can("discrepancies.write"),
    Hca: can("quality.write"),
  };
  return { read, write };
}
