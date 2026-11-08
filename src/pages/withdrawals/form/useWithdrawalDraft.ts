import { useEffect, useEffectEvent } from "react";
import { clearEnterpriseFormDraft, readEnterpriseFormDraft, writeEnterpriseFormDraft } from "../../../lib/enterpriseFormDrafts";
import type { WithdrawalDraft } from "./withdrawalDraft";

/** Borrador PF-FOR-068 en el navegador: se recupera al abrir (y si cambia la clave) y se guarda o descarta a pedido. */
export function useWithdrawalDraft(storageKey: string | null, restore: (draft: WithdrawalDraft) => void) {
  const restoreDraft = useEffectEvent(restore);

  useEffect(() => {
    if (!storageKey) return;
    try {
      const parsed = readEnterpriseFormDraft<WithdrawalDraft>(storageKey);
      if (parsed) restoreDraft(parsed);
    } catch {
      /** ignorar borrador corrupto */
    }
  }, [storageKey]);

  return {
    save: (draft: WithdrawalDraft) => writeEnterpriseFormDraft(storageKey, draft),
    clear: () => clearEnterpriseFormDraft(storageKey),
  };
}
