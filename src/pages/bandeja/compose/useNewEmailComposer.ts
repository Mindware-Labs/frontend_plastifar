import { useRef, useState } from "react";
import { ApiError } from "../../../api/client";
import { emailsApi } from "../../../api/emails";
import { useSensitiveSendGuard } from "../../../components/app/useSensitiveSendGuard";
import { useAuth } from "../../../context/useAuth";
import { invalidateMailContactDirectory } from "../../../hooks/useMailContactDirectory";
import { blocksToEmailHtml, blocksToText } from "../../../lib/emailHtml";
import { useReplyAttachments } from "../detail/useReplyAttachments";
import { useReplyRecipients } from "../detail/useReplyRecipients";
import { useComposerSendCelebration, type ComposerSendCelebrationPayload } from "../useComposerSendCelebration";
import { newEmailCelebration, newEmailMissingItems } from "./newEmailRules";
import { useNewEmailContent } from "./useNewEmailContent";

/** Correo nuevo desde la casilla de soporte: destinatarios, contenido, adjuntos, validación y envío con celebración. */
export function useNewEmailComposer(onSent: () => void) {
  const { user } = useAuth();
  const { inputRefs, ...recipients } = useReplyRecipients();
  const to = recipients.forwardTo;
  const content = useNewEmailContent(to, user);
  const [error, setError] = useState<string | null>(null);
  const attachments = useReplyAttachments(setError);
  const [sending, setSending] = useState(false);
  const { celebration, celebrate, isCelebrating, isExiting } = useComposerSendCelebration();
  const { guard, dialog: sensitiveDialog } = useSensitiveSendGuard();
  /** Lo enviado se sigue mostrando mientras el panel sale, aunque la celebración ya terminó. */
  const [sendHold, setSendHold] = useState<ComposerSendCelebrationPayload | null>(null);
  // La marca del envío nace con el editor: un reintento la repite y no duplica el correo.
  const tokenRef = useRef(crypto.randomUUID());
  const containerRef = useRef<HTMLDivElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);

  const missing = newEmailMissingItems({
    to,
    cc: recipients.cc,
    bcc: recipients.bcc,
    subject: content.subject,
    text: content.text,
  });
  const ready = missing.length === 0;

  async function sendNow(sensitiveConfirmed: string | undefined) {
    if (sending || isCelebrating || !ready) return;
    setSending(true);
    setError(null);

    const resolved = content.resolved();

    try {
      await emailsApi.compose({
        to,
        cc: recipients.cc.trim() || undefined,
        bcc: recipients.bcc.trim() || undefined,
        subject: resolved.subject,
        body: blocksToText(resolved.blocks),
        bodyHtml: blocksToEmailHtml(resolved.blocks),
        files: attachments.files,
        clientToken: tokenRef.current,
        sensitiveConfirmed,
      });
      setSending(false);
      invalidateMailContactDirectory();
      const payload = newEmailCelebration(to, resolved.subject, attachments.files.length);
      celebrate(payload, () => {
        setSendHold(payload);
        onSent();
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo enviar el correo");
      setSending(false);
    }
  }

  /** Revisa datos sensibles en asunto y cuerpo antes de enviar. */
  function send() {
    if (sending || isCelebrating || !ready) return;
    guard(`${content.subject}\n${content.text}`, sendNow);
  }

  function focusField(fieldId: string) {
    if (recipients.focusField(fieldId)) return;
    if (fieldId === "subject") {
      subjectRef.current?.focus();
    } else if (fieldId === "body") {
      const editorEl = containerRef.current?.querySelector('[contenteditable="true"]');
      if (editorEl instanceof HTMLElement) editorEl.focus();
    }
  }

  return {
    recipients,
    inputRefs,
    subjectRef,
    containerRef,
    content,
    attachments,
    error,
    sending,
    missing,
    ready,
    send,
    focusField,
    isCelebrating,
    successPayload: celebration ?? sendHold,
    celebrationExiting: isExiting,
    sendHeld: sendHold !== null,
    sensitiveDialog,
  };
}
