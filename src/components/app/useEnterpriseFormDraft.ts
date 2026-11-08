import { useEffect, useEffectEvent, useRef } from "react";
import { useReceipts } from "../../context/useReceipts";
import { readEnterpriseFormDraft, writeEnterpriseFormDraft } from "../../lib/enterpriseFormDrafts";

interface EnterpriseFormDraftOptions<T extends { values: unknown }> {
  /** null en edición o sin ticket: entonces no hay borrador. */
  storageKey: string | null;
  /** Código del formato (p. ej. «PF-FOR-291») y del caso, para el recibo. */
  formCode: string;
  caseCode: string;
  /** Acción del recibo, p. ej. «guardar-borrador-discrepancia». */
  receiptAction: string;
  snapshot: () => T;
  /** Recibe el borrador leído del navegador; solo se garantiza `values`, el resto debe validarse. */
  restore: (draft: Partial<T> & Pick<T, "values">) => void;
}

/** Borrador local de un formulario PF-FOR: se recupera una vez al abrir y se guarda cuando la persona lo pide. */
export function useEnterpriseFormDraft<T extends { values: unknown } & Record<string, unknown>>({
  storageKey,
  formCode,
  caseCode,
  receiptAction,
  snapshot,
  restore,
}: EnterpriseFormDraftOptions<T>) {
  const receipts = useReceipts();
  const loadedRef = useRef(false);
  const restoreDraft = useEffectEvent(restore);

  useEffect(() => {
    if (!storageKey || loadedRef.current) return;
    const draft = readEnterpriseFormDraft<Partial<T>>(storageKey);
    if (!draft?.values) return;
    loadedRef.current = true;
    restoreDraft(draft as Partial<T> & Pick<T, "values">);
  }, [storageKey]);

  const save = () => {
    if (!storageKey) return;
    if (!writeEnterpriseFormDraft(storageKey, snapshot())) {
      receipts.failed({
        action: receiptAction,
        title: "No se pudo guardar el borrador",
        detail: "Revisa el espacio del navegador e inténtalo de nuevo.",
      });
      return;
    }
    receipts.done({
      action: receiptAction,
      title: "Borrador guardado",
      detail: `${formCode}${caseCode ? ` · ${caseCode}` : ""}`,
    });
  };

  return { save };
}
