import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ticketsApi } from "../../../../api/tickets";
import { useSensitiveSendGuard } from "../../../../components/app/useSensitiveSendGuard";
import { useAuth } from "../../../../context/useAuth";
import { useReceipts } from "../../../../context/useReceipts";
import { openOverlay } from "../../../../hooks/overlayStack";
import { useSidePanelMotion } from "../../../../hooks/useSidePanelMotion";
import { useUploadFeedback } from "../../../../hooks/useUploadFeedback";
import {
  buildCannedVariableContext,
  replaceRecipientVariablesInBlocks,
  type CannedVariableContext,
} from "../../../../lib/cannedVariables";
import { blocksToEmailHtml, blocksToText } from "../../../../lib/emailHtml";
import type { TicketDetailResponse } from "../../../../types/api";
import { textToBlocks } from "../../../bandeja/textToBlocks";
import {
  TICKET_REPLY_SEND_CELEBRATION_MS,
  useComposerSendCelebration,
} from "../../../bandeja/useComposerSendCelebration";
import type { TicketDetailTab } from "../../TicketTimelineSheet";
import { validateAttachments } from "../ticketAttachments";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface UseTicketReplyOptions {
  ticket: TicketDetailResponse | null;
  ticketId: number | null;
  recipientEmail: string | null;
  activeTab: TicketDetailTab;
  refreshTicket: () => Promise<void>;
}

/** Respuesta al cliente: el mismo editor que la bandeja, porque lo que sale de aquí también es un correo. */
export function useTicketReply({ ticket, ticketId, recipientEmail, activeTab, refreshTicket }: UseTicketReplyOptions) {
  const { user } = useAuth();
  const receipts = useReceipts();
  const [isOpen, setIsOpen] = useState(false);
  const panel = useSidePanelMotion<HTMLDivElement>(isOpen);
  const celebration = useComposerSendCelebration(TICKET_REPLY_SEND_CELEBRATION_MS);
  const [conversationReveal, setConversationReveal] = useState(false);
  const wasMountedRef = useRef(false);

  const [blocks, setBlocks] = useState<unknown>(null);
  // Remontar el editor es la forma de vaciarlo: su contenido inicial no es controlado.
  const [editorKey, setEditorKey] = useState(0);
  const prevVarCtxRef = useRef<CannedVariableContext | undefined>(undefined);
  const [attachments, setAttachments] = useState<File[]>([]);
  const attachFeedback = useUploadFeedback({ duration: 2200, exitDuration: 360 });
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const { guard, dialog: sensitiveDialog } = useSensitiveSendGuard();

  const cannedVariableContext = useMemo(() => {
    if (!ticket || !recipientEmail) return undefined;
    const contactName = ticket.contactName?.trim() || ticket.requesterName?.trim() || recipientEmail;
    return buildCannedVariableContext({
      user,
      contactName,
      contactEmail: recipientEmail,
      ticketId: ticket.id,
      ticketNumber: ticket.number,
    });
  }, [ticket, recipientEmail, user]);

  // Si cambia el destinatario, las variables ya insertadas en el borrador se reescriben con el nuevo.
  useEffect(() => {
    if (!cannedVariableContext) return;
    const nextEmail = cannedVariableContext.contactEmail?.trim();
    if (!nextEmail || !EMAIL_PATTERN.test(nextEmail)) return;
    const { blocks: updated, changed } = replaceRecipientVariablesInBlocks(
      blocks,
      prevVarCtxRef.current,
      cannedVariableContext,
    );
    if (changed) {
      setBlocks(updated);
      setEditorKey((key) => key + 1);
    }
    prevVarCtxRef.current = cannedVariableContext;
  }, [cannedVariableContext, blocks]);

  const insertCanned = useCallback(
    (body: string) => {
      const current = Array.isArray(blocks) ? (blocks as unknown[]) : [];
      setBlocks([...current, ...textToBlocks(body)]);
      setEditorKey((key) => key + 1);
      prevVarCtxRef.current = cannedVariableContext;
    },
    [blocks, cannedVariableContext],
  );

  useEffect(() => {
    if (isOpen && activeTab !== "conversacion") setIsOpen(false);
  }, [activeTab, isOpen]);

  // Al desmontarse el compositor, el hilo reaparece con su animación de entrada.
  useEffect(() => {
    if (panel.mounted) {
      wasMountedRef.current = true;
      return;
    }
    if (!wasMountedRef.current) return;
    wasMountedRef.current = false;
    setConversationReveal(true);
  }, [panel.mounted]);

  useEffect(() => {
    if (!conversationReveal) return;
    const timer = window.setTimeout(() => setConversationReveal(false), 480);
    return () => window.clearTimeout(timer);
  }, [conversationReveal]);

  // El editor tapa solo la zona del ticket (asunto + hilo): Escape cierra salvo que haya un modal encima.
  useEffect(() => {
    if (!isOpen) return;
    const overlay = openOverlay();
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && overlay.isTop()) setIsOpen(false);
    }
    document.addEventListener("keydown", handleEscape);
    return () => {
      overlay.close();
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const text = blocksToText(blocks);
  const ready = Boolean(recipientEmail) && text.trim().length > 0;
  const celebrating = celebration.isCelebrating;

  const changeBlocks = (next: unknown) => {
    setBlocks(next);
    if (sendError) setSendError(null);
  };

  const pickFiles = (input: HTMLInputElement) => {
    if (!input.files) return;
    const chosen = Array.from(input.files);
    const problem = validateAttachments(chosen, attachments);
    if (problem) {
      setSendError(problem);
      return;
    }
    setSendError(null);
    setAttachments((prev) => [...prev, ...chosen]);
    input.value = "";
    attachFeedback.trigger();
  };

  const sendNow = async (sensitiveConfirmed: string | undefined) => {
    if (ticketId == null || !ready || sending || celebrating) return;
    try {
      setSending(true);
      setSendError(null);
      const formData = new FormData();
      formData.append("Direction", "Saliente");
      formData.append("BodyText", text.trim());
      if (sensitiveConfirmed) formData.append("SensitiveConfirmed", sensitiveConfirmed);
      // El formato lo lleva el HTML; el texto plano viaja como alternativa del correo.
      formData.append("BodyHtml", blocksToEmailHtml(blocks));
      attachments.forEach((file) => formData.append("Attachments", file));

      await ticketsApi.createMessage(ticketId, formData);
      void refreshTicket();

      setSending(false);
      celebration.celebrate(
        {
          kind: "reply",
          title: "Respuesta enviada correctamente",
          detail: recipientEmail ?? ticket?.number ?? "",
          subject: ticket?.subject ? `Re: ${ticket.subject}` : undefined,
          attachmentsCount: attachments.length > 0 ? attachments.length : undefined,
        },
        () => {
          setBlocks(null);
          setEditorKey((key) => key + 1);
          setAttachments([]);
          panel.snap();
          setIsOpen(false);
          setConversationReveal(true);
          void refreshTicket();
          receipts.done({ action: "responder-ticket", title: "Respuesta enviada", detail: ticket?.number });
        },
      );
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "Ocurrió un error al enviar la respuesta.");
      setSending(false);
    }
  };

  const send = () => {
    if (ticketId == null || !ready || sending || celebrating) return;
    guard(text, sendNow);
  };

  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    panelRef: panel.ref,
    composerMounted: panel.mounted,
    composerExiting: panel.exiting,
    conversationReveal,
    recipientEmail,
    cannedVariableContext,
    insertCanned,
    blocks,
    editorKey,
    changeBlocks,
    attachments,
    setAttachments,
    attachFeedback,
    pickFiles,
    sending,
    sendError,
    clearSendError: () => setSendError(null),
    ready,
    celebrating,
    successPayload: celebration.celebration,
    celebrationExiting: celebration.isExiting,
    send,
    sensitiveDialog,
  };
}

export type TicketReplyController = ReturnType<typeof useTicketReply>;
