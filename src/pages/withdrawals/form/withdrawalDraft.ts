import type { WithdrawalReason } from "../../../types/withdrawals";
import type { WithdrawalLineDraft } from "../WithdrawalLinesSpreadsheet";
import { linesFromDraft } from "./withdrawalLines.ts";

/** Forma del borrador PF-FOR-068 en el navegador; se conserva para no perder los ya guardados. */
export type WithdrawalDraft = {
  step?: number;
  requestDate?: string;
  reason?: WithdrawalReason;
  errorOrigin?: string;
  currency?: string;
  lines?: Partial<WithdrawalLineDraft>[];
};

export interface WithdrawalDraftSetters {
  setStep: (step: number) => void;
  setRequestDate: (value: string) => void;
  setReason: (value: WithdrawalReason) => void;
  setErrorOrigin: (value: string) => void;
  setCurrency: (value: string) => void;
  setLines: (lines: WithdrawalLineDraft[]) => void;
}

/** Aplica el borrador campo a campo, en orden; lo que no tenga la forma esperada se ignora. */
export function applyWithdrawalDraft(draft: WithdrawalDraft, set: WithdrawalDraftSetters): void {
  if (typeof draft.step === "number" && draft.step >= 1 && draft.step <= 2) set.setStep(draft.step);
  if (typeof draft.requestDate === "string") set.setRequestDate(draft.requestDate);
  if (draft.reason === "Por devolución" || draft.reason === "Por cambio") set.setReason(draft.reason);
  if (typeof draft.errorOrigin === "string") set.setErrorOrigin(draft.errorOrigin);
  if (typeof draft.currency === "string") set.setCurrency(draft.currency);
  if (Array.isArray(draft.lines) && draft.lines.length > 0) set.setLines(linesFromDraft(draft.lines));
}
