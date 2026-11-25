import { useCallback, useEffect, useEffectEvent, useMemo, useState } from "react";
import { claimsApi } from "../../../api/claims";
import { ApiError } from "../../../api/client";
import { discrepanciesApi } from "../../../api/discrepancies";
import { fetchAllPages } from "../../../api/paging";
import { productLinesApi } from "../../../api/productLines";
import { qualityApi } from "../../../api/quality";
import { withdrawalsApi } from "../../../api/withdrawals";
import type { ActionPlanItem } from "../../../types/quality";
import type { ProductLine } from "../../../types/settings";
import type { FormScopeKind } from "./formScope";
import { buildRegisteredForms, type TicketFormRecords } from "./registeredForms";
import type { FormReadPermissions } from "./useFormPermissions";

const EMPTY_RECORDS: TicketFormRecords = { claim: null, withdrawals: [], discrepancies: [], sheets: [] };

export type HcaPlansBySheet = Record<number, ActionPlanItem[] | undefined>;

interface UseTicketFormsOptions {
  ticketId: number;
  read: FormReadPermissions;
  scopeKind: FormScopeKind;
  onHasFormsChanged?: (hasForms: boolean) => void;
}

/** Rechazo real (red o servidor); sin permiso, 403 y 404 se leen como «nada que mostrar». */
function isLoadFailure(result: PromiseSettledResult<unknown>): boolean {
  if (result.status !== "rejected" || result.reason === "no-permission") return false;
  return !(result.reason instanceof ApiError && (result.reason.status === 403 || result.reason.status === 404));
}

/** Formularios registrados del ticket, planes de acción de sus HCA y líneas de producto para editarlas. */
export function useTicketForms({ ticketId, read, scopeKind, onHasFormsChanged }: UseTicketFormsOptions) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [records, setRecords] = useState<TicketFormRecords>(EMPTY_RECORDS);
  const [productLines, setProductLines] = useState<ProductLine[]>([]);
  const [hcaPlans, setHcaPlans] = useState<HcaPlansBySheet>({});

  /** Pide el plan de una HCA; devuelve con qué cancelar la escritura si deja de interesar. */
  const loadHcaPlan = useCallback((sheetId: number) => {
    let cancelled = false;
    qualityApi.planItems
      .list(sheetId, { page: 1, pageSize: 50 })
      .then((res) => {
        if (!cancelled) setHcaPlans((prev) => ({ ...prev, [sheetId]: res.items }));
      })
      .catch(() => {
        if (!cancelled) setHcaPlans((prev) => ({ ...prev, [sheetId]: [] }));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const reload = async () => {
    setLoading(true);
    setError(null);
    try {
      const [claimRes, withRes, discRes, sheetRes] = await Promise.allSettled([
        read.claims ? claimsApi.getByTicket(ticketId) : Promise.reject("no-permission"),
        read.withdrawals ? withdrawalsApi.listByTicket(ticketId) : Promise.reject("no-permission"),
        read.discrepancies ? discrepanciesApi.listByTicket(ticketId) : Promise.reject("no-permission"),
        read.quality ? qualityApi.sheets.listByTicket(ticketId) : Promise.reject("no-permission"),
      ]);
      const failure = [claimRes, withRes, discRes, sheetRes].find(isLoadFailure);
      if (failure?.status === "rejected") throw failure.reason;
      const next: TicketFormRecords = {
        claim: claimRes.status === "fulfilled" ? claimRes.value.claim : null,
        withdrawals: withRes.status === "fulfilled" ? withRes.value.map((d) => d.withdrawal) : [],
        discrepancies: discRes.status === "fulfilled" ? discRes.value : [],
        sheets: sheetRes.status === "fulfilled" ? sheetRes.value : [],
      };
      setRecords(next);
      setHcaPlans({});
      // Los planes de HCA se precargan en segundo plano para que cambiar de pestaña sea instantáneo.
      next.sheets.forEach((s) => loadHcaPlan(s.id));
      onHasFormsChanged?.(
        Boolean(next.claim || next.withdrawals.length > 0 || next.discrepancies.length > 0 || next.sheets.length > 0),
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : scopeKind === "task"
            ? "Error al cargar los formularios de la tarea"
            : "Error al cargar los formularios del ticket",
      );
    } finally {
      setLoading(false);
    }
  };

  const loadForTicket = useEffectEvent(() => void reload());
  useEffect(() => {
    loadForTicket();
  }, [ticketId]);

  // Las líneas de producto solo hacen falta para editar una HCA.
  const sheetsCount = records.sheets.length;
  useEffect(() => {
    if (sheetsCount === 0 || productLines.length > 0) return;
    fetchAllPages<ProductLine>((page, pageSize) => productLinesApi.list({ page, pageSize }))
      .then(setProductLines)
      .catch(() => setProductLines([]));
  }, [sheetsCount, productLines.length]);

  const registeredForms = useMemo(() => buildRegisteredForms(records), [records]);

  return { loading, error, registeredForms, productLines, hcaPlans, loadHcaPlan, reload };
}

/** Si la HCA visible aún no tiene su plan (la precarga falló o no llegó), lo pide. */
export function useActiveHcaPlan(
  activeSheetId: number | null,
  hcaPlans: HcaPlansBySheet,
  loadHcaPlan: (sheetId: number) => () => void,
) {
  useEffect(() => {
    if (activeSheetId === null || hcaPlans[activeSheetId] !== undefined) return;
    return loadHcaPlan(activeSheetId);
  }, [activeSheetId, hcaPlans, loadHcaPlan]);
}
