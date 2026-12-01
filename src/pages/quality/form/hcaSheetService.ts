import { ApiError } from "../../../api/client";
import { qualityApi, type SaveSheetRequest } from "../../../api/quality";
import type { CorrectiveActionSheet, HcaParticipant } from "../../../types/quality";
import {
  changedParticipants,
  completePlanRows,
  newParticipantPayloads,
  planItemPayload,
  removedParticipantIds,
} from "./hcaFormValues";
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

export interface SaveHcaResult {
  sheet: CorrectiveActionSheet;
  /** Cambios de evidencia que no entraron, con su motivo; el resto de la hoja sí quedó guardado. */
  evidenceFailures: string[];
}

/** Un fallo con un archivo no corta el guardado: repetir un alta a medias duplicaría la hoja. */
async function saveEvidence(itemId: number, row: HcaPlanRowValues): Promise<string[]> {
  const failures: string[] = [];
  const attempt = async (name: string, change: () => Promise<unknown>) => {
    try {
      await change();
    } catch (error) {
      failures.push(`${name}: ${error instanceof ApiError ? error.message : "no se pudo conectar"}`);
    }
  };
  for (const id of row.removedEvidenceIds) {
    const name = row.evidence.find((file) => file.id === id)?.fileName ?? "Archivo";
    await attempt(name, () => qualityApi.planItems.removeEvidence(itemId, id));
  }
  for (const file of row.evidenceFiles) {
    await attempt(file.name, () => qualityApi.planItems.uploadEvidence(itemId, [file]));
  }
  return failures;
}

/** Guarda la hoja, luego su plan con sus evidencias y sus participantes, uno a uno, y la devuelve como quedó en el servidor. */
export async function saveHcaSheet({
  sheetId,
  request,
  planRows,
  participantRows,
  originalParticipants,
}: SaveHcaInput): Promise<SaveHcaResult> {
  const saved = sheetId ? await qualityApi.sheets.update(sheetId, request) : await qualityApi.sheets.create(request);

  const evidenceFailures: string[] = [];
  for (const row of completePlanRows(planRows)) {
    const payload = planItemPayload(row);
    const item = row.serverId
      ? await qualityApi.planItems.update(row.serverId, payload)
      : await qualityApi.planItems.create(saved.id, payload);
    evidenceFailures.push(...(await saveEvidence(item.id, row)));
  }
  for (const id of removedParticipantIds(originalParticipants, participantRows)) {
    await qualityApi.participants.remove(id);
  }
  for (const { id, data } of changedParticipants(originalParticipants, participantRows)) {
    await qualityApi.participants.update(id, data);
  }
  for (const payload of newParticipantPayloads(participantRows)) {
    await qualityApi.participants.add(saved.id, payload);
  }

  return { sheet: (await qualityApi.sheets.get(saved.id)).sheet, evidenceFailures };
}
