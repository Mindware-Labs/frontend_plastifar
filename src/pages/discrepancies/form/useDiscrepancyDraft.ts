import { useEffect, useEffectEvent, useRef } from "react";
import { useReceipts } from "../../../context/useReceipts";
import { DISCREPANCY_FORM_CONTROL } from "../../../lib/discrepancies";
import { readEnterpriseFormDraft, writeEnterpriseFormDraft } from "../../../lib/enterpriseFormDrafts";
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

/** Recupera el borrador una vez al abrir y lo guarda cuando la persona lo pide. */
export function useDiscrepancyDraft({ storageKey, snapshot, restore, caseCode }: UseDiscrepancyDraftOptions) {
  const receipts = useReceipts();
  const loadedRef = useRef(false);
  const restoreDraft = useEffectEvent(restore);

  useEffect(() => {
    if (!storageKey || loadedRef.current) return;
    const draft = readEnterpriseFormDraft<Partial<DiscrepancyDraftSnapshot>>(storageKey);
    if (!draft?.values) return;
    loadedRef.current = true;
    // El borrador viene del navegador: cada parte se valida antes de restaurarla.
    restoreDraft({
      values: draft.values,
      step: typeof draft.step === "number" && draft.step >= 1 && draft.step <= 3 ? draft.step : undefined,
      activeLineIndex: typeof draft.activeLineIndex === "number" ? Math.max(0, draft.activeLineIndex) : undefined,
      discrepancyDate: typeof draft.discrepancyDate === "string" ? draft.discrepancyDate : undefined,
      checks: draft.checks && typeof draft.checks === "object" ? draft.checks : undefined,
    });
  }, [storageKey]);

  const save = () => {
    if (!storageKey) return;
    if (!writeEnterpriseFormDraft(storageKey, snapshot())) {
      receipts.failed({
        action: "guardar-borrador-discrepancia",
        title: "No se pudo guardar el borrador",
        detail: "Revisa el espacio del navegador e inténtalo de nuevo.",
      });
      return;
    }
    receipts.done({
      action: "guardar-borrador-discrepancia",
      title: "Borrador guardado",
      detail: `${DISCREPANCY_FORM_CONTROL.code}${caseCode ? ` · ${caseCode}` : ""}`,
    });
  };

  return { save };
}
