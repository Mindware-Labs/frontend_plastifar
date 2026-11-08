import { useEffect, useMemo, useState } from "react";
import { prefersReducedMotion } from "../../../hooks/motion";
import { formatInstant } from "../../../lib/dates";
import {
  ENTERPRISE_FORM_PICKER_META,
  clearEnterpriseFormDraft,
  enterpriseFormDraftKeyForPicker,
  readEnterpriseFormDraft,
  type EnterpriseFormPickerKey,
} from "../../../lib/enterpriseFormDrafts";
import { OFFICIAL_FORMS } from "./officialFormsCatalog";

const LANDING_EXIT_MS = 360;
const PICKER_KEYS: EnterpriseFormPickerKey[] = ["Reclamacion", "RetiroMercancia", "DiscrepanciaCarga", "Hca"];

type DraftMeta = { savedAt?: number; step?: number };

export interface DraftResumePrompt {
  pickerKey: EnterpriseFormPickerKey;
  savedAt?: number;
  step?: number;
  start: () => void;
}

export function draftSavedAtLabel(savedAt: number | undefined): string | null {
  return typeof savedAt === "number" ? formatInstant(new Date(savedAt).toISOString()) : null;
}

function readPendingDrafts(ticketId: number) {
  return PICKER_KEYS.flatMap((pickerKey) => {
    const draftKey = enterpriseFormDraftKeyForPicker(pickerKey, ticketId);
    const draft = readEnterpriseFormDraft<DraftMeta>(draftKey);
    if (!draft) return [];
    const meta = ENTERPRISE_FORM_PICKER_META[pickerKey];
    const catalog = OFFICIAL_FORMS.find((form) => form.key === pickerKey);
    return [
      {
        pickerKey,
        draftKey,
        formCode: meta.formCode,
        title: catalog?.title ?? meta.title,
        dept: catalog?.dept,
        savedAtLabel: draftSavedAtLabel(draft.savedAt),
        stepLabel: typeof draft.step === "number" ? `Paso ${draft.step}` : null,
      },
    ];
  });
}

/** Borradores locales de formularios del ticket: aviso de retomar, portada de pendientes y su descarte. */
export function useEnterpriseFormDrafts(ticketId: number) {
  const [refreshToken, setRefreshToken] = useState(0);
  const [landingDismissed, setLandingDismissed] = useState(false);
  const [landingExiting, setLandingExiting] = useState(false);
  const [gridStaggerIn, setGridStaggerIn] = useState(false);
  const [resumePrompt, setResumePrompt] = useState<DraftResumePrompt | null>(null);

  // localStorage no avisa de cambios: `refreshToken` fuerza la relectura tras abrir, cerrar o descartar.
  const pendingDrafts = useMemo(() => {
    void refreshToken;
    return readPendingDrafts(ticketId);
  }, [ticketId, refreshToken]);
  const draftKeys = useMemo(() => new Set(pendingDrafts.map((d) => d.pickerKey)), [pendingDrafts]);

  useEffect(() => {
    if (!landingExiting) return;
    const timer = window.setTimeout(() => {
      setLandingDismissed(true);
      setLandingExiting(false);
      setGridStaggerIn(true);
    }, LANDING_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [landingExiting]);

  const refresh = () => setRefreshToken((value) => value + 1);

  /** Si hay borrador del formato, pregunta antes de empezar; si no, empieza directamente. */
  const beginFormStart = (pickerKey: EnterpriseFormPickerKey, start: () => void) => {
    const draft = readEnterpriseFormDraft<DraftMeta>(enterpriseFormDraftKeyForPicker(pickerKey, ticketId));
    if (!draft) {
      start();
      return;
    }
    setResumePrompt({
      pickerKey,
      savedAt: typeof draft.savedAt === "number" ? draft.savedAt : undefined,
      step: typeof draft.step === "number" ? draft.step : undefined,
      start,
    });
  };

  /** Lectura en vivo, sin pasar por `pendingDrafts`, para el selector de formulario nuevo. */
  const hasStoredDraft = (pickerKey: EnterpriseFormPickerKey) =>
    Boolean(readEnterpriseFormDraft(enterpriseFormDraftKeyForPicker(pickerKey, ticketId)));

  const resumeFromPrompt = () => {
    if (!resumePrompt) return;
    setResumePrompt(null);
    resumePrompt.start();
  };

  /** Al volver de un formulario en modo página, la portada de borradores se muestra de nuevo. */
  const resetAfterInlineForm = () => {
    setLandingDismissed(false);
    setLandingExiting(false);
    setGridStaggerIn(false);
    refresh();
  };

  const browseOfficialForms = () => {
    if (prefersReducedMotion()) {
      setLandingDismissed(true);
      return;
    }
    setLandingExiting(true);
  };

  const discardDraft = (pickerKey: EnterpriseFormPickerKey) => {
    const draft = pendingDrafts.find((item) => item.pickerKey === pickerKey);
    if (draft) clearEnterpriseFormDraft(draft.draftKey);
    refresh();
  };

  return {
    pendingDrafts,
    draftKeys,
    landingDismissed,
    landingExiting,
    gridStaggerIn,
    resumePrompt,
    beginFormStart,
    hasStoredDraft,
    resumeFromPrompt,
    cancelPrompt: () => setResumePrompt(null),
    resetAfterInlineForm,
    browseOfficialForms,
    discardDraft,
  };
}
