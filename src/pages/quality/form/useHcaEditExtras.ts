import { useEffect, useEffectEvent, useRef, useState } from "react";
import { qualityApi } from "../../../api/quality";
import type { CorrectiveActionSheet, HcaParticipant } from "../../../types/quality";
import { participantRowsFromSheet, planRowsFromServer, planStaffLabels } from "./hcaFormValues";
import type { HcaParticipantRowValues, HcaPlanRowValues } from "./hcaSchema";

interface UseHcaEditExtrasOptions {
  sheet: CorrectiveActionSheet | undefined;
  user: Parameters<typeof participantRowsFromSheet>[1];
  replacePlan: (rows: HcaPlanRowValues[]) => void;
  setPlanStaffLabels: (labels: Record<number, string>) => void;
  replaceParticipants: (rows: HcaParticipantRowValues[]) => void;
}

/** En edición, trae el plan de acción y vuelca los participantes de la hoja; se pide una vez por hoja. */
export function useHcaEditExtras({ sheet, user, replacePlan, setPlanStaffLabels, replaceParticipants }: UseHcaEditExtrasOptions) {
  const sheetId = sheet?.id;
  /** Hoja cuya carga ya terminó (bien o mal); mientras no coincida con la abierta, se está cargando. */
  const [settledSheetId, setSettledSheetId] = useState<number | undefined>(undefined);
  /** Participantes como estaban al abrir: al guardar, los que falten se borran. */
  const originalParticipantsRef = useRef<HcaParticipant[]>(sheet?.participants ?? []);

  const load = useEffectEvent((isCancelled: () => boolean) => {
    if (!sheet) return;
    const loadingId = sheet.id;
    qualityApi.planItems
      .list(loadingId, { page: 1, pageSize: 50 })
      .then((planRes) => {
        if (isCancelled()) return;
        if (planRes.items.length > 0) {
          setPlanStaffLabels(planStaffLabels(planRes.items));
          replacePlan(planRowsFromServer(planRes.items));
        }
        originalParticipantsRef.current = sheet.participants;
        replaceParticipants(participantRowsFromSheet(sheet.participants, user));
      })
      // El detalle de la hoja ya trae participantes; el plan es opcional al cargar.
      .catch(() => {})
      .finally(() => {
        if (!isCancelled()) setSettledSheetId(loadingId);
      });
  });

  useEffect(() => {
    if (sheetId === undefined) return;
    let cancelled = false;
    load(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [sheetId]);

  return { loading: sheetId !== undefined && settledSheetId !== sheetId, originalParticipantsRef };
}
