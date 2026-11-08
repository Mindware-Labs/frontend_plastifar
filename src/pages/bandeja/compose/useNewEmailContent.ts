import { useEffect, useMemo, useRef, useState } from "react";
import type { AuthUser } from "../../../context/useAuth";
import { useMailContactDirectory } from "../../../hooks/useMailContactDirectory";
import {
  buildCannedVariableContext,
  parseRecipientAddress,
  replaceRecipientVariablesInBlocks,
  replaceRecipientVariablesInText,
  type CannedVariableContext,
} from "../../../lib/cannedVariables";
import { blocksToText } from "../../../lib/emailHtml";
import { textToBlocks } from "../textToBlocks";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Asunto y cuerpo del correo nuevo; las variables de destinatario siguen a lo escrito en «Para». */
export function useNewEmailContent(to: string, user: AuthUser | null) {
  const directory = useMailContactDirectory();
  const [subject, setSubject] = useState("");
  const [blocks, setBlocks] = useState<unknown>(null);
  /** Contenido inicial del editor; cambiarlo exige remontarlo (`editorKey`), porque solo lo lee al montar. */
  const [initialBlocks, setInitialBlocks] = useState<unknown>(null);
  const [editorKey, setEditorKey] = useState(0);
  const prevCtxRef = useRef<CannedVariableContext | undefined>(undefined);

  const cannedContext = useMemo(() => {
    const parsed = parseRecipientAddress(to);
    const contactEmail = parsed.email;
    const directoryMatch = contactEmail
      ? directory.find((c) => c.email.toLowerCase() === contactEmail.toLowerCase())
      : undefined;
    const contactName = parsed.name || directoryMatch?.name || contactEmail;
    return buildCannedVariableContext({ user, contactName, contactEmail });
  }, [directory, to, user]);

  // Una plantilla insertada antes de escribir «Para» se completa en cuanto el destinatario es un correo válido.
  useEffect(() => {
    const nextEmail = cannedContext.contactEmail?.trim();
    if (!nextEmail || !EMAIL_PATTERN.test(nextEmail)) return;

    const prevCtx = prevCtxRef.current;
    const { blocks: updatedBlocks, changed } = replaceRecipientVariablesInBlocks(blocks, prevCtx, cannedContext);
    if (changed) {
      setInitialBlocks(updatedBlocks);
      setBlocks(updatedBlocks);
      setEditorKey((key) => key + 1);
    }

    setSubject((current) => {
      if (!current) return current;
      return replaceRecipientVariablesInText(current, prevCtx, cannedContext);
    });

    prevCtxRef.current = cannedContext;
  }, [blocks, cannedContext]);

  /** El texto elegido se suma a lo escrito y, si no hay asunto, propone el suyo. */
  function insertCanned(text: string, suggestedSubject?: string) {
    if (suggestedSubject && !subject.trim()) {
      setSubject(suggestedSubject);
    }
    const next = [...(Array.isArray(blocks) ? (blocks as unknown[]) : []), ...textToBlocks(text)];
    setInitialBlocks(next);
    setBlocks(next);
    setEditorKey((key) => key + 1);
    prevCtxRef.current = cannedContext;
  }

  /** Asunto y cuerpo con las variables ya resueltas, tal como salen al enviar. */
  function resolved() {
    return {
      blocks: replaceRecipientVariablesInBlocks(blocks, prevCtxRef.current, cannedContext).blocks,
      subject: replaceRecipientVariablesInText(subject, prevCtxRef.current, cannedContext),
    };
  }

  return {
    subject,
    setSubject,
    blocks,
    setBlocks,
    initialBlocks,
    editorKey,
    text: blocksToText(blocks),
    cannedContext,
    insertCanned,
    resolved,
  };
}
