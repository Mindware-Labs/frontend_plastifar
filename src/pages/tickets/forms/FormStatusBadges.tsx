import { AlertTriangle } from "lucide-react";
import { claimQualitySectionTone, getClaimQualitySectionLabel } from "../../../lib/claimQualitySection";
import type { CustomerClaim } from "../../../types/claims";
import { ClaimStatusBadge } from "../../claims/ClaimStatusBadge";
import { DiscrepancyStatusBadge } from "../../discrepancies/DiscrepancyStatusBadge";
import { HcaStatusBadge } from "../../quality/StatusBadges";
import { WithdrawalStatusBadge } from "../../withdrawals/WithdrawalStatusBadge";
import type { RegisteredFormItem } from "./formTypes";

const QUALITY_TONE_CLASS = {
  emerald: "border-emerald-200/80 bg-emerald-50 text-emerald-800",
  slate: "border-zinc-200 bg-zinc-100 text-zinc-600",
} as const;

/** Estado del formulario junto al título, con los avisos propios de cada formato. */
export function FormStatusBadges({ form }: { form: RegisteredFormItem }) {
  switch (form.type) {
    case "reclamacion":
      return (
        <>
          <ClaimStatusBadge status={form.data.status} />
          <ClaimQualityChip status={form.data.qualitySectionStatus} />
        </>
      );
    case "retiro":
      return <WithdrawalStatusBadge status={form.data.status} />;
    case "discrepancia": {
      const hasSecurityFinding = (form.data.discrepancy.checks || []).some((c) => c.result === "Positivo");
      return (
        <div className="flex items-center gap-1.5">
          <DiscrepancyStatusBadge status={form.data.discrepancy.status} />
          {hasSecurityFinding && (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200/80 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
              <AlertTriangle className="size-3 text-amber-600" />
              Novedad de seguridad
            </span>
          )}
        </div>
      );
    }
    case "hca":
      return <HcaStatusBadge status={form.data.status} />;
  }
}

function ClaimQualityChip({ status }: { status: CustomerClaim["qualitySectionStatus"] }) {
  const tone = claimQualitySectionTone(status);
  const toneClass =
    tone === "emerald" || tone === "slate" ? QUALITY_TONE_CLASS[tone] : "border-amber-200/80 bg-amber-50 text-amber-900";
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${toneClass}`}>
      {getClaimQualitySectionLabel(status)}
    </span>
  );
}
