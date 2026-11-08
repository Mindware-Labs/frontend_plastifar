import { useEnterpriseFormDraft } from "../../../components/app/useEnterpriseFormDraft";
import { DISCREPANCY_FORM_CONTROL } from "../../../lib/discrepancies";
import type { DiscrepancyFormValues } from "./discrepancySchema";
import type { SecurityChecks } from "./securityChecklist";

export type DiscrepancyStep = 1 | 2 | 3;

/** Lo que se guarda para retomar la investigación; alias (no interfaz) para encajar en `Record<string, unknown>`. */
export type DiscrepancyDraftSnapshot = {
  step: DiscrepancyStep;
  values: DiscrepancyFormValues;
  activeLineIndex: number;
  discrepancyDate: string;
  checks: SecurityChecks;
};

interface UseDiscrepancyDraftOptions {
  /** null en edición o sin ticket: entonces no hay borrador. */
  storageKey: string | null;
  snapshot: () => DiscrepancyDraftSnapshot;
  /** Recibe solo las partes válidas del borrador; las ausentes no se tocan. */
  restore: (draft: Partial<DiscrepancyDraftSnapshot> & { values: DiscrepancyFormValues }) => void;
  /** Código del caso para el recibo («PF-FOR-291 · PLT-…»). */
  caseCode: string;
}

/** Borrador de la investigación: el genérico de PF-FOR, validando cada parte antes de restaurarla. */
export function useDiscrepancyDraft({ storageKey, snapshot, restore, caseCode }: UseDiscrepancyDraftOptions) {
  return useEnterpriseFormDraft<DiscrepancyDraftSnapshot>({
    storageKey,
    formCode: DISCREPANCY_FORM_CONTROL.code,
    caseCode,
    receiptAction: "guardar-borrador-discrepancia",
    snapshot,
    restore: (draft) =>
      restore({
        values: draft.values,
        step: typeof draft.step === "number" && draft.step >= 1 && draft.step <= 3 ? draft.step : undefined,
        activeLineIndex: typeof draft.activeLineIndex === "number" ? Math.max(0, draft.activeLineIndex) : undefined,
        discrepancyDate: typeof draft.discrepancyDate === "string" ? draft.discrepancyDate : undefined,
        checks: draft.checks && typeof draft.checks === "object" ? draft.checks : undefined,
      }),
  });
}
