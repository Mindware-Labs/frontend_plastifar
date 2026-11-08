import { qualityApi, type SaveSheetRequest } from "../../../api/quality";
import type { CorrectiveActionSheet, HcaParticipant } from "../../../types/quality";
import { completePlanRows, newParticipantPayloads, planItemPayload, removedParticipantIds } from "./hcaFormValues";
import type { HcaParticipantRowValues, HcaPlanRowValues } from "./hcaSchema";

interface SaveHcaInput {
  /** Ausente = alta. */
  sheetId: number | undefined;
  request: SaveSheetRequest;
  planRows: HcaPlanRowValues[];
  participantRows: HcaParticipantRowValues[];
  /** Participantes como estaban al abrir, para saber cuáles se quitaron. */
  originalParticipants: HcaParticipant[];
}

/** Guarda la hoja, luego su plan y sus participantes, uno a uno, y devuelve la hoja tal como quedó en el servidor. */
export async function saveHcaSheet({
  sheetId,
  request,
  planRows,
  participantRows,
  originalParticipants,
}: SaveHcaInput): Promise<CorrectiveActionSheet> {
  const saved = sheetId ? await qualityApi.sheets.update(sheetId, request) : await qualityApi.sheets.create(request);

  for (const row of completePlanRows(planRows)) {
    const payload = planItemPayload(row);
    if (row.serverId) await qualityApi.planItems.update(row.serverId, payload);
    else await qualityApi.planItems.create(saved.id, payload);
  }
  for (const id of removedParticipantIds(originalParticipants, participantRows)) {
    await qualityApi.participants.remove(id);
  }
  for (const payload of newParticipantPayloads(participantRows)) {
    await qualityApi.participants.add(saved.id, payload);
  }

  return (await qualityApi.sheets.get(saved.id)).sheet;
}
