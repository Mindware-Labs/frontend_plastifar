import type { HcaParticipantRowValues } from "./hcaSchema";

export const TAKEN_PARTICIPANT_LABEL = "Ya seleccionado";

/** Motivo por el que esa persona no puede ir en la fila `except`: ya figura en otra. */
export function takenParticipantReason(
  rows: readonly Partial<HcaParticipantRowValues>[],
  except: number,
  staffId: string,
): string | undefined {
  const taken = rows.some((row, index) => index !== except && row.kind === "personal" && row.staffId === staffId);
  return taken ? TAKEN_PARTICIPANT_LABEL : undefined;
}
