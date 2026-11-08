import { useEffect, useMemo, useRef, useState } from "react";
import type { AuthUser } from "../../../context/useAuth";
import {
  buildCannedVariableContext,
  parseRecipientAddress,
  replaceRecipientVariablesInBlocks,
  type CannedVariableContext,
} from "../../../lib/cannedVariables";
import { blocksToText } from "../../../lib/emailHtml";
import type { EmailDetailResponse } from "../../../types/api";
import { textToBlocks } from "../textToBlocks";
import type { ComposerMode } from "./replyComposerRules";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Variables de respuestas guardadas: el contacto del hilo o, al reenviar, el destinatario escrito. */
function cannedContextFor(email: EmailDetailResponse, mode: ComposerMode, forwardTo: string, user: AuthUser | null) {
  const inbound = email.direction === "Inbound";
  const threadEmail = inbound ? email.fromEmail : (email.toEmails[0] ?? email.fromEmail);
  const threadName = inbound ? (email.fromName ?? email.fromEmail) : threadEmail;
  const ticket = { ticketId: email.ticketId, ticketNumber: email.ticketNumber };
  if (mode === "forward" && forwardTo.trim()) {
    const parsed = parseRecipientAddress(forwardTo);
    if (parsed.email) {
      return buildCannedVariableContext({ user, contactName: parsed.name ?? parsed.email, contactEmail: parsed.email, ...ticket });
    }
  }
  return buildCannedVariableContext({ user, contactName: threadName, contactEmail: threadEmail, ...ticket });
}

/** Contenido del editor: los bloques escritos, los que se cargan al abrir y las respuestas guardadas que se insertan. */
export function useReplyContent(email: EmailDetailResponse | null, mode: ComposerMode, forwardTo: string, user: AuthUser | null) {
  const [blocks, setBlocks] = useState<unknown>(null);
  /** Contenido inicial del editor; cambiarlo exige remontarlo (`editorKey`), porque solo lo lee al montar. */
  const [initialBlocks, setInitialBlocks] = useState<unknown>(null);
  const [editorKey, setEditorKey] = useState(0);
  const prevVarCtxRef = useRef<CannedVariableContext | undefined>(undefined);

  const cannedContext = useMemo(
    () => (email ? cannedContextFor(email, mode, forwardTo, user) : undefined),
    [email, mode, forwardTo, user],
  );

  // Si cambia el destinatario, las variables ya insertadas se reescriben con el nuevo.
  useEffect(() => {
    if (!cannedContext) return;
    const nextEmail = cannedContext.contactEmail?.trim();
    if (!nextEmail || !EMAIL_PATTERN.test(nextEmail)) return;
    const { blocks: updated, changed } = replaceRecipientVariablesInBlocks(blocks, prevVarCtxRef.current, cannedContext);
    if (changed) {
      setInitialBlocks(updated);
      setBlocks(updated);
      setEditorKey((key) => key + 1);
    }
    prevVarCtxRef.current = cannedContext;
  }, [cannedContext, blocks]);

  /** El texto elegido se suma a lo escrito. */
  const insertCanned = (body: string) => {
    const current = Array.isArray(blocks) ? (blocks as unknown[]) : [];
    const next = [...current, ...textToBlocks(body)];
    setInitialBlocks(next);
    setBlocks(next);
    setEditorKey((key) => key + 1);
    prevVarCtxRef.current = cannedContext;
  };

  /** Carga un contenido (borrador o vacío) como punto de partida del editor. */
  const load = (next: unknown) => {
    setInitialBlocks(next);
    setBlocks(next);
  };

  return {
    blocks,
    setBlocks,
    initialBlocks,
    editorKey,
    // Texto plano: sirve para el aviso de vacío y como cuerpo sin formato.
    text: blocksToText(blocks),
    cannedContext,
    insertCanned,
    load,
  };
}
