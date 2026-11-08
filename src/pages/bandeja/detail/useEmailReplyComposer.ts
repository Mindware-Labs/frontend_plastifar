import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../../../api/client";
import { emailsApi } from "../../../api/emails";
import { useSensitiveSendGuard } from "../../../components/app/useSensitiveSendGuard";
import type { AuthUser } from "../../../context/useAuth";
import { invalidateMailContactDirectory } from "../../../hooks/useMailContactDirectory";
import { useSidePanelMotion } from "../../../hooks/useSidePanelMotion";
import { clearDraft, readDraft, writeDraft } from "../../../lib/drafts";
import { blocksToEmailHtml } from "../../../lib/emailHtml";
import type { EmailDetailResponse } from "../../../types/api";
import { useComposerSendCelebration, type ComposerSendCelebrationPayload } from "../useComposerSendCelebration";
import { composerSubject, replyMissingItems, sendReceiptCopy, type ComposerMode } from "./replyComposerRules";
import { useReplyAttachments } from "./useReplyAttachments";
import { useReplyContent } from "./useReplyContent";
import { useReplyRecipients } from "./useReplyRecipients";

interface UseEmailReplyComposerOptions {
  email: EmailDetailResponse | null;
  emailId: number;
  user: AuthUser | null;
  canMailSend: boolean;
  setEmail: (email: EmailDetailResponse) => void;
  onSent?: () => void;
}

/** Responder o reenviar el correo abierto: borrador local, validación, envío con aviso de datos sensibles y celebración. */
export function useEmailReplyComposer({ email, emailId, user, canMailSend, setEmail, onSent }: UseEmailReplyComposerOptions) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<ComposerMode>("reply");
  const [includeAttachments, setIncludeAttachments] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Una por apertura: el servidor descarta un segundo envío con la misma. */
  const tokenRef = useRef("");
  const containerRef = useRef<HTMLElement | null>(null);
  const { mounted: panelMounted, exiting: panelExiting, ref: panelRef, snap: snapPanel } = useSidePanelMotion(isOpen);
  const { celebration, celebrate, isCelebrating, isExiting: celebrationExiting } = useComposerSendCelebration();
  /** Lo enviado se sigue mostrando mientras el panel sale, aunque la celebración ya terminó. */
  const [sendHold, setSendHold] = useState<ComposerSendCelebrationPayload | null>(null);
  const [detailReveal, setDetailReveal] = useState(false);
  const { inputRefs, ...recipients } = useReplyRecipients();
  const content = useReplyContent(email, mode, recipients.forwardTo, user);
  const attachments = useReplyAttachments(setError);
  const { guard, dialog: sensitiveDialog } = useSensitiveSendGuard();
  const isForward = mode === "forward";

  useEffect(() => {
    if (!canMailSend && isOpen) setIsOpen(false);
  }, [canMailSend, isOpen]);

  // Mientras el editor está abierto, lo escrito se guarda como borrador del correo.
  useEffect(() => {
    if (!isOpen) return;
    writeDraft(String(emailId), {
      blocks: content.blocks,
      body: content.text,
      cc: recipients.cc,
      bcc: recipients.bcc,
      to: isForward ? recipients.forwardTo : undefined,
    });
  }, [isOpen, emailId, content.blocks, content.text, recipients.cc, recipients.bcc, recipients.forwardTo, isForward]);

  // Cuando el panel termina de salir tras enviar, el correo reaparece con su animación.
  useEffect(() => {
    if (panelMounted || !sendHold) return;
    setSendHold(null);
    setDetailReveal(true);
  }, [panelMounted, sendHold]);

  useEffect(() => {
    if (!detailReveal) return;
    const timer = window.setTimeout(() => setDetailReveal(false), 480);
    return () => window.clearTimeout(timer);
  }, [detailReveal]);

  const missing = replyMissingItems({
    mode,
    forwardTo: recipients.forwardTo,
    cc: recipients.cc,
    bcc: recipients.bcc,
    text: content.text,
  });
  const ready = missing.length === 0;

  const reset = () => {
    content.load(null);
    recipients.reset();
    setIncludeAttachments(true);
    attachments.reset();
  };

  const open = (nextMode: ComposerMode) => {
    tokenRef.current = crypto.randomUUID();
    setMode(nextMode);
    const draft = readDraft(String(emailId));
    if (draft) {
      content.load(draft.blocks ?? null);
      recipients.restore(draft, nextMode === "forward");
    }
    setIsOpen(true);
  };

  const close = () => {
    if (!isCelebrating) setSendHold(null);
    setIsOpen(false);
    setError(null);
  };

  const sendNow = async (sensitiveConfirmed: string | undefined) => {
    if (!email || sending || isCelebrating || !ready) return;
    setSending(true);
    setError(null);
    const input = {
      body: content.text,
      bodyHtml: blocksToEmailHtml(content.blocks),
      cc: recipients.cc.trim() || undefined,
      bcc: recipients.bcc.trim() || undefined,
      files: attachments.files,
      clientToken: tokenRef.current,
      sensitiveConfirmed,
    };
    try {
      const sent = isForward
        ? await emailsApi.forward(email.id, { ...input, to: recipients.forwardTo, includeAttachments })
        : await emailsApi.reply(email.id, input);
      const queued = sent.deliveryStatus === "Queued";
      const receipt = sendReceiptCopy(queued, mode, isForward ? recipients.forwardTo : (email.fromName ?? email.fromEmail));
      const totalAttachments =
        attachments.files.length + (isForward && includeAttachments ? email.attachments.length : 0);
      setSending(false);
      invalidateMailContactDirectory();
      const payload: ComposerSendCelebrationPayload = {
        kind: queued ? "queued" : isForward ? "forward" : "reply",
        title: receipt.title,
        detail: receipt.detail,
        subject: composerSubject(email.subject, mode),
        attachmentsCount: totalAttachments > 0 ? totalAttachments : undefined,
      };
      celebrate(payload, () => {
        setSendHold(payload);
        clearDraft(String(email.id));
        // El reenvío abre conversación propia: no forma parte de este hilo.
        if (!isForward) setEmail({ ...email, thread: [...(email.thread ?? []), sent] });
        reset();
        snapPanel();
        setIsOpen(false);
        onSent?.();
      });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : isForward ? "No se pudo reenviar el correo" : "No se pudo enviar la respuesta",
      );
      setSending(false);
    }
  };

  const send = () => {
    if (!email || sending || isCelebrating || !ready) return;
    guard(content.text, sendNow);
  };

  const focusField = (fieldId: string) => {
    if (recipients.focusField(fieldId) || fieldId !== "body") return;
    const editor = containerRef.current?.querySelector('[contenteditable="true"]');
    if (editor instanceof HTMLElement) editor.focus();
  };

  /** El mismo nodo sirve al panel animado y para buscar el editor al enfocar el cuerpo. */
  const setPanelNode = useCallback(
    (node: HTMLDivElement | null) => {
      panelRef.current = node;
      containerRef.current = node;
    },
    [panelRef],
  );

  const successPayload = celebration ?? sendHold;

  return {
    isOpen,
    mode,
    open,
    close,
    recipients,
    inputRefs,
    content,
    attachments,
    includeAttachments,
    setIncludeAttachments,
    sending,
    error,
    missing,
    ready,
    send,
    focusField,
    isCelebrating,
    successPayload,
    successExiting: celebrationExiting || (sendHold !== null && panelExiting),
    panelMounted,
    panelExiting,
    setPanelNode,
    detailReveal,
    sensitiveDialog,
  };
}

export type EmailReplyComposer = ReturnType<typeof useEmailReplyComposer>;
