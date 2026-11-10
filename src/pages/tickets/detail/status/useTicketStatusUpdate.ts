import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { fetchAllPages } from "../../../../api/paging";
import { ticketsApi } from "../../../../api/tickets";
import { ticketVerdictsApi } from "../../../../api/ticketVerdicts";
import { useReceipts } from "../../../../context/useReceipts";
import { prefersReducedMotion } from "../../../../hooks/motion";
import { useModalAnimation } from "../../../../hooks/useModalAnimation";
import { useSettle } from "../../../../hooks/useSettle";
import { useUploadFeedback } from "../../../../hooks/useUploadFeedback";
import type { TicketDetailResponse, TicketVerdictOption } from "../../../../types/api";
import { validateAttachments } from "../ticketAttachments";
import { TICKET_UPDATE_CELEBRATION_MS } from "./TicketStatusUpdateCelebration";
import { getAvailableTransitions, getUpdateCategory } from "./ticketTransitions";
import {
  buildStatusUpdateFormData,
  getClosingCommentMissing,
  getConfirmError,
  getReasonMissing,
  getStep1Missing,
  getVerdictMissing,
  type UpdateStep,
} from "./updateStatusFlow";

/** Margen tras avanzar de paso en el que se ignora el envío (doble clic o activación residual). */
const STEP_ENTER_GUARD_MS = 400;
const CELEBRATION_EXIT_MS = 320;

interface UseTicketStatusUpdateOptions {
  ticket: Pick<TicketDetailResponse, "id" | "number" | "status">;
  openTasksCount: number;
  /** Desmonta el diálogo; se llama al terminar su animación de salida. */
  onClose: () => void;
  refreshTicket: () => Promise<void>;
}

/** Estado y reglas del diálogo de 3 pasos (veredicto) o 2 pasos (resto de transiciones). */
export function useTicketStatusUpdate({ ticket, openTasksCount, onClose, refreshTicket }: UseTicketStatusUpdateOptions) {
  const receipts = useReceipts();
  const [step, setStep] = useState<UpdateStep>(1);
  const [direction, setDirection] = useState<"forward" | "backward">("forward");
  const [targetStatus, setTargetStatus] = useState(() => getAvailableTransitions(ticket.status)[0]?.target ?? "");
  const [verdictId, setVerdictIdState] = useState("");
  const [comment, setCommentState] = useState("");
  const [notifyClient, setNotifyClient] = useState(false);
  const [verdictOptions, setVerdictOptions] = useState<TicketVerdictOption[]>([]);
  const [loadingVerdicts, setLoadingVerdicts] = useState(true);
  const [verdictAttachments, setVerdictAttachments] = useState<File[]>([]);
  const [isDraggingVerdict, setIsDraggingVerdict] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationExiting, setCelebrationExiting] = useState(false);
  const verdictFeedback = useUploadFeedback({ duration: 2300, exitDuration: 360 });
  const [settle, triggerSettle] = useSettle();
  const { isExiting, requestClose } = useModalAnimation();

  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showCelebrationRef = useRef(showCelebration);
  showCelebrationRef.current = showCelebration;
  const stepEnteredAtRef = useRef(0);

  // La categoria se recalcula del estado actual del ticket, no de una lista guardada al abrir.
  const availableTransitions = getAvailableTransitions(ticket.status);
  const category = getUpdateCategory(ticket.status, targetStatus);

  useEffect(() => {
    fetchAllPages((page, pageSize) => ticketVerdictsApi.list({ page, pageSize, status: "activos" }))
      .then((items) => setVerdictOptions(items.map((v) => ({ id: v.id, name: v.name }))))
      .catch(() => setVerdictOptions([]))
      .finally(() => setLoadingVerdicts(false));
  }, []);

  const clearTimers = useCallback(() => {
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    successTimerRef.current = null;
    dismissTimerRef.current = null;
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const finalize = useCallback(() => {
    clearTimers();
    onClose();
  }, [clearTimers, onClose]);

  // Con la celebración visible, primero se desvanece ella y después sale el diálogo.
  const requestDismiss = useCallback(() => {
    clearTimers();
    if (showCelebrationRef.current && !prefersReducedMotion()) {
      setCelebrationExiting(true);
      dismissTimerRef.current = setTimeout(() => {
        dismissTimerRef.current = null;
        requestClose();
      }, CELEBRATION_EXIT_MS);
      return;
    }
    requestClose();
  }, [clearTimers, requestClose]);

  const fail = (message: string) => {
    setError(message);
    triggerSettle();
  };

  const clearError = () => {
    if (error) setError(null);
  };

  const enterStep = (next: UpdateStep) => {
    setError(null);
    stepEnteredAtRef.current = Date.now();
    setDirection("forward");
    setStep(next);
  };

  const continueFromStep1 = (event?: MouseEvent) => {
    event?.preventDefault();
    if (!targetStatus) return fail("Selecciona una opción");
    enterStep(2);
  };

  const continueToStep3 = (event?: MouseEvent | FormEvent) => {
    event?.preventDefault();
    if (!verdictId) return fail("Selecciona un veredicto");
    enterStep(3);
  };

  const goBack = (to: UpdateStep) => {
    setError(null);
    setDirection("backward");
    setStep(to);
  };

  const jumpToStep = (to: UpdateStep) => {
    setDirection("backward");
    setStep(to);
  };

  const selectTarget = (target: string) => {
    if (target !== targetStatus) {
      setTargetStatus(target);
      setVerdictIdState("");
      setCommentState("");
    }
    clearError();
  };

  const selectTargetAndContinue = (target: string) => {
    setTargetStatus(target);
    setVerdictIdState("");
    setCommentState("");
    enterStep(2);
  };

  const setVerdictId = (value: string) => {
    setVerdictIdState(value);
    clearError();
  };

  const setComment = (value: string) => {
    setCommentState(value);
    clearError();
  };

  const addVerdictFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const chosen = Array.from(files);
    const problem = validateAttachments(chosen, verdictAttachments);
    if (problem) return fail(problem);
    setError(null);
    setVerdictAttachments((prev) => [...prev, ...chosen]);
    verdictFeedback.trigger();
  };

  const confirm = async (event?: FormEvent) => {
    event?.preventDefault();
    if (Date.now() - stepEnteredAtRef.current < STEP_ENTER_GUARD_MS) return;
    const problem = getConfirmError(category, verdictId, comment);
    if (problem) return fail(problem);

    try {
      setTransitioning(true);
      setError(null);
      const formData = buildStatusUpdateFormData({
        targetStatus,
        category,
        verdictId,
        comment,
        notifyClient,
        attachments: verdictAttachments,
      });
      await ticketsApi.updateStatus(ticket.id, formData);
      await refreshTicket();
      receipts.done({ action: "estado-ticket", title: "Estado del ticket actualizado", detail: ticket.number });

      setSuccess(true);
      setShowCelebration(true);
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      successTimerRef.current = setTimeout(requestDismiss, TICKET_UPDATE_CELEBRATION_MS);
    } catch (err) {
      fail(err instanceof Error ? err.message : "Error al actualizar");
    } finally {
      setTransitioning(false);
    }
  };

  const step1Missing = useMemo(() => getStep1Missing(targetStatus, openTasksCount), [targetStatus, openTasksCount]);
  const verdictMissing = useMemo(() => getVerdictMissing(verdictId), [verdictId]);
  const closingMissing = useMemo(() => getClosingCommentMissing(comment), [comment]);
  const reasonMissing = useMemo(() => getReasonMissing(category, comment), [category, comment]);

  return {
    step,
    direction,
    category,
    availableTransitions,
    targetStatus,
    verdictId,
    comment,
    notifyClient,
    setNotifyClient,
    verdictOptions,
    loadingVerdicts,
    verdictAttachments,
    setVerdictAttachments,
    isDraggingVerdict,
    setIsDraggingVerdict,
    verdictFeedback,
    transitioning,
    error,
    clearError,
    success,
    showCelebration,
    celebrationExiting,
    settle,
    isExiting,
    missing: { step1: step1Missing, verdict: verdictMissing, closing: closingMissing, reason: reasonMissing },
    continueFromStep1,
    continueToStep3,
    goBack,
    jumpToStep,
    selectTarget,
    selectTargetAndContinue,
    setVerdictId,
    setComment,
    addVerdictFiles,
    confirm,
    requestDismiss,
    finalize,
  };
}

export type TicketStatusUpdateFlow = ReturnType<typeof useTicketStatusUpdate>;
