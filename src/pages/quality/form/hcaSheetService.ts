import { ApiError } from "../../../api/client";
import { qualityApi, type SaveSheetRequest } from "../../../api/quality";
import type { CorrectiveActionSheet, HcaParticipant } from "../../../types/quality";
import {
  changedParticipants,
  completePlanRows,
  isNewParticipant,
  participantPayload,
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
  /**
   * Avisos de cada paso que ya quedó en el servidor. Si un paso posterior falla,
   * el formulario los anota para que reintentar continúe como edición de lo ya
   * guardado y no dé de alta otra hoja, otra acción u otro participante.
   */
  progress?: SaveHcaProgress;
}

export interface SaveHcaProgress {
  onSheetSaved?: (sheetId: number) => void;
  /** `index` es la posición del renglón en `planRows`. */
  onPlanItemSaved?: (index: number, itemId: number) => void;
  onParticipantRemoved?: (participantId: number) => void;
  /** `index` es la posición del renglón en `participantRows`. */
  onParticipantAdded?: (index: number, participant: HcaParticipant) => void;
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
  progress,
}: SaveHcaInput): Promise<SaveHcaResult> {
  const saved = sheetId ? await qualityApi.sheets.update(sheetId, request) : await qualityApi.sheets.create(request);
  progress?.onSheetSaved?.(saved.id);

  const evidenceFailures: string[] = [];
  const complete = new Set(completePlanRows(planRows));
  for (const [index, row] of planRows.entries()) {
    if (!complete.has(row)) continue;
    const payload = planItemPayload(row);
    const item = row.serverId
      ? await qualityApi.planItems.update(row.serverId, payload)
      : await qualityApi.planItems.create(saved.id, payload);
    evidenceFailures.push(...(await saveEvidence(item.id, row)));
    progress?.onPlanItemSaved?.(index, item.id);
  }
  for (const id of removedParticipantIds(originalParticipants, participantRows)) {
    await qualityApi.participants.remove(id);
    progress?.onParticipantRemoved?.(id);
  }
  for (const { id, data } of changedParticipants(originalParticipants, participantRows)) {
    await qualityApi.participants.update(id, data);
  }
  for (const [index, row] of participantRows.entries()) {
    if (!isNewParticipant(row)) continue;
    const participant = await qualityApi.participants.add(saved.id, participantPayload(row));
    progress?.onParticipantAdded?.(index, participant);
  }

  return { sheet: (await qualityApi.sheets.get(saved.id)).sheet, evidenceFailures };
}
