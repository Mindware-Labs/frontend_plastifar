import { useState } from "react";
import { ApiError } from "../../../api/client";
import { emailsApi } from "../../../api/emails";
import { useReceipts } from "../../../context/useReceipts";
import type { EmailAttachmentResponse, EmailDetailResponse } from "../../../types/api";

export interface MoveKind {
  action: string;
  done: string;
  failed: string;
  run: (id: number) => Promise<void>;
}

export const MOVES = {
  archivar: { action: "archivar", done: "Archivado", failed: "No se pudo archivar", run: (id) => emailsApi.archive(id) },
  papelera: {
    action: "papelera",
    done: "Movido a la papelera",
    failed: "No se pudo mover a la papelera",
    run: (id) => emailsApi.trash(id),
  },
  restaurar: {
    action: "restaurar",
    done: "Devuelto a la bandeja",
    failed: "No se pudo restaurar",
    run: (id) => emailsApi.restore(id),
  },
} satisfies Record<string, MoveKind>;

const errorDetail = (err: unknown) => (err instanceof ApiError ? err.message : undefined);

interface UseEmailActionsOptions {
  email: EmailDetailResponse | null;
  setEmail: (email: EmailDetailResponse) => void;
  /** Destacado según la lista, que manda sobre lo que trajo el detalle. */
  starredProp: boolean | undefined;
  onMoved: () => void;
  onStarred?: (starred: boolean) => void;
}

/** Acciones de la barra y del hilo sobre el correo abierto, cada una con su recibo de éxito o fallo. */
export function useEmailActions({ email, setEmail, starredProp, onMoved, onStarred }: UseEmailActionsOptions) {
  const receipts = useReceipts();
  const [moving, setMoving] = useState(false);
  const [starring, setStarring] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [exporting, setExporting] = useState(false);

  /** La lista se entera al instante; si el servidor falla se avisa en vez de dar el correo por movido. */
  const move = async (kind: MoveKind) => {
    if (!email || moving) return;
    setMoving(true);
    const moved = email;
    onMoved();
    try {
      await kind.run(moved.id);
      receipts.done({
        action: kind.action,
        title: kind.done,
        detail: moved.fromName ?? moved.fromEmail,
        undo:
          kind.action === "restaurar"
            ? undefined
            : {
                label: "Devolver a la bandeja",
                run: async () => {
                  await emailsApi.restore(moved.id);
                  onMoved();
                },
              },
      });
    } catch (err) {
      receipts.failed({ action: kind.action, title: kind.failed, detail: errorDetail(err) });
    } finally {
      setMoving(false);
    }
  };

  /** Cambio optimista: se revierte si el servidor no lo acepta. */
  const toggleStar = async () => {
    if (!email || starring) return;
    const previous = starredProp ?? email.starred;
    const next = !previous;
    setStarring(true);
    setEmail({ ...email, starred: next });
    onStarred?.(next);
    try {
      await emailsApi.toggleStar(email.id, next);
      receipts.done({
        action: next ? "destacar" : "quitar-destacado",
        title: next ? "Añadido a destacados" : "Quitado de destacados",
        detail: email.subject || (email.fromName ?? email.fromEmail),
      });
    } catch (err) {
      setEmail({ ...email, starred: previous });
      onStarred?.(previous);
      receipts.failed({ action: "destacar", title: "No se pudo actualizar destacados", detail: errorDetail(err) });
    } finally {
      setStarring(false);
    }
  };

  /** Vuelve a encolar un envío que agotó sus reintentos; el estado pasa a «en cola» al instante. */
  const retry = async (messageId: number) => {
    if (!email || retrying) return;
    setRetrying(true);
    try {
      const updated = await emailsApi.retry(messageId);
      setEmail({ ...email, thread: (email.thread ?? []).map((m) => (m.id === updated.id ? updated : m)) });
      receipts.done({ action: "reintentar", title: "Vuelto a la cola de salida", detail: updated.toEmails.join(", ") });
    } catch (err) {
      receipts.failed({ action: "reintentar", title: "No se pudo reintentar", detail: errorDetail(err) });
    } finally {
      setRetrying(false);
    }
  };

  const exportConversation = async (includeNotes: boolean) => {
    if (!email || exporting) return;
    setExporting(true);
    try {
      const { blob, fileName } = await emailsApi.exportConversation(email.id, includeNotes);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName ?? `conversacion-${email.id}.pdf`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      receipts.done({ action: "exportar", title: "Conversación exportada", detail: anchor.download });
    } catch (err) {
      receipts.failed({ action: "exportar", title: "No se pudo exportar", detail: errorDetail(err) });
    } finally {
      setExporting(false);
    }
  };

  /** Un ejecutable no se abre en el visor: solo se descarga, y después de avisar. */
  const downloadDangerous = async (attachment: EmailAttachmentResponse) => {
    if (!email) return;
    try {
      const link = await emailsApi.attachmentLink(email.id, attachment.id, true);
      window.open(link.url, "_blank", "noopener");
    } catch (err) {
      receipts.failed({ action: "descargar", title: "No se pudo descargar", detail: errorDetail(err) });
    }
  };

  return { moving, starring, retrying, exporting, move, toggleStar, retry, exportConversation, downloadDangerous };
}
