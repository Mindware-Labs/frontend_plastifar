import type { CustomerClaim } from "../../../types/claims";
import type { DiscrepancyDetail } from "../../../types/discrepancies";
import type { CorrectiveActionSheet } from "../../../types/quality";
import type { MerchandiseWithdrawal } from "../../../types/withdrawals";
import { normalizeClaimStatus } from "../../claims/ClaimStatusBadge";
import { normalizeDiscrepancyStatus } from "../../discrepancies/DiscrepancyStatusBadge";
import { normalizeWithdrawalStatus } from "../../withdrawals/WithdrawalStatusBadge";
import type { RegisteredFormItem } from "./formTypes";

export interface TicketFormRecords {
  claim: CustomerClaim | null;
  withdrawals: MerchandiseWithdrawal[];
  discrepancies: DiscrepancyDetail[];
  sheets: CorrectiveActionSheet[];
}

/** Lista navegable de formularios del ticket, en el orden reclamación, retiros, discrepancias, HCA. */
export function buildRegisteredForms({ claim, withdrawals, discrepancies, sheets }: TicketFormRecords): RegisteredFormItem[] {
  const list: RegisteredFormItem[] = [];
  if (claim) {
    list.push({
      key: `claim-${claim.id}`,
      type: "reclamacion",
      code: "PF-FOR-034",
      title: "Reclamación de Clientes",
      badgeText: normalizeClaimStatus(claim.status),
      data: claim,
    });
  }
  withdrawals.forEach((w) =>
    list.push({
      key: `withdrawal-${w.id}`,
      type: "retiro",
      code: "PF-FOR-068",
      title: `Retiro ${w.number}`,
      badgeText: normalizeWithdrawalStatus(w.status),
      data: w,
    }),
  );
  discrepancies.forEach((d) =>
    list.push({
      key: `discrepancy-${d.discrepancy.id}`,
      type: "discrepancia",
      code: "PF-FOR-291",
      title: `Discrepancia ${d.discrepancy.number}`,
      badgeText: normalizeDiscrepancyStatus(d.discrepancy.status),
      data: d,
    }),
  );
  sheets.forEach((s) =>
    list.push({
      key: `sheet-${s.id}`,
      type: "hca",
      code: "PF-FOR-109",
      title: `HCA ${s.number}`,
      badgeText: s.status,
      data: s,
    }),
  );
  return list;
}
