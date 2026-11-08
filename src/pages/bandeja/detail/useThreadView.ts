import { useEffect, useRef, useState } from "react";
import { emailsApi } from "../../../api/emails";
import { openOverlay } from "../../../hooks/overlayStack";
import type { EmailBodyResponse, EmailThreadMessageResponse } from "../../../types/api";
import { needsFullBody } from "./emailThread";

/** Mensaje del hilo abierto encima del correo, su cuerpo completo (pedido y guardado por id) y el historial plegable. */
export function useThreadView(emailId: number, thread: EmailThreadMessageResponse[] | undefined) {
  const [openMessageId, setOpenMessageId] = useState<number | null>(null);
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const [bodies, setBodies] = useState<Record<number, EmailBodyResponse | "error">>({});

  // Solo al cambiar de correo: al volver a la vista viva se respeta lo que estaba abierto.
  const shownEmailIdRef = useRef(emailId);
  useEffect(() => {
    if (shownEmailIdRef.current === emailId) return;
    shownEmailIdRef.current = emailId;
    setHistoryExpanded(false);
    setOpenMessageId(null);
  }, [emailId]);

  // El mensaje abierto tapa el correo: Escape lo cierra salvo que haya un modal encima.
  useEffect(() => {
    if (openMessageId === null) return;
    const overlay = openOverlay();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && overlay.isTop()) setOpenMessageId(null);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      overlay.close();
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMessageId]);

  useEffect(() => {
    if (openMessageId === null || bodies[openMessageId] !== undefined) return;
    const message = thread?.find((m) => m.id === openMessageId);
    if (!message || !needsFullBody(message)) return;
    let cancelled = false;
    emailsApi
      .body(openMessageId)
      .then((body) => {
        if (!cancelled) setBodies((current) => ({ ...current, [openMessageId]: body }));
      })
      .catch(() => {
        if (!cancelled) setBodies((current) => ({ ...current, [openMessageId]: "error" }));
      });
    return () => {
      cancelled = true;
    };
  }, [openMessageId, bodies, thread]);

  /** Olvida el fallo para que el efecto vuelva a pedir el cuerpo. */
  const retryBody = (messageId: number) =>
    setBodies((current) => {
      const next = { ...current };
      delete next[messageId];
      return next;
    });

  return {
    openMessageId,
    toggleMessage: (messageId: number) => setOpenMessageId((current) => (current === messageId ? null : messageId)),
    closeMessage: () => setOpenMessageId(null),
    historyExpanded,
    toggleHistory: () => setHistoryExpanded((open) => !open),
    bodies,
    retryBody,
  };
}
