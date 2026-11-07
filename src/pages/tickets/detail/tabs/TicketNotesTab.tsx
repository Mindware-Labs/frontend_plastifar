import { Lock, Plus } from "lucide-react";
import { useMemo } from "react";
import { ticketsApi } from "../../../../api/tickets";
import { InternalNoteThread } from "../../../../components/notes/InternalNoteThread";
import { Button } from "../../../../components/ui/Button";
import { useAuth } from "../../../../context/useAuth";
import { useReceipts } from "../../../../context/useReceipts";
import type { TicketAttachmentResponse, TicketMessageResponse } from "../../../../types/api";
import { AttachmentChip } from "../../TicketMessageCard";
import { toInternalNoteThreadItems } from "../ticketDetailModel";

interface TicketNotesTabProps {
  ticketId: number;
  ticketNumber: string;
  internalNotes: TicketMessageResponse[];
  canWrite: boolean;
  onAddNote: () => void;
  onOpenAttachment: (attachments: TicketAttachmentResponse[], attachmentId: number) => void;
  refreshTicket: () => Promise<void>;
}

/** Notas internas del equipo en hilos; nunca salen por correo. */
export function TicketNotesTab({
  ticketId,
  ticketNumber,
  internalNotes,
  canWrite,
  onAddNote,
  onOpenAttachment,
  refreshTicket,
}: TicketNotesTabProps) {
  const { user } = useAuth();
  const receipts = useReceipts();
  const threadItems = useMemo(() => toInternalNoteThreadItems(internalNotes), [internalNotes]);

  const replyToNote = async (parentId: number, body: string) => {
    const formData = new FormData();
    formData.append("Direction", "Interna");
    formData.append("BodyText", body);
    formData.append("ParentMessageId", String(parentId));
    await ticketsApi.createMessage(ticketId, formData);
    await refreshTicket();
    receipts.done({ action: "nota-ticket-respuesta", title: "Respuesta guardada", detail: ticketNumber });
  };

  if (internalNotes.length === 0) {
    return (
      <div className="space-y-2.5">
        <div className="rounded-lg border border-dashed border-amber-200/80 bg-amber-50/20 px-6 py-8 text-center">
          <div className="mx-auto flex size-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <Lock className="size-4" strokeWidth={2.25} />
          </div>
          <p className="mt-2.5 font-heading text-[14px] font-semibold text-zinc-800">Nada anotado todavía</p>
          <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-zinc-500">
            Aquí queda lo que el equipo necesita saber y el cliente no: cómo fue la llamada, qué se intentó
            ya, con quién quedó pendiente. Nunca sale por correo.
          </p>
          {canWrite && (
            <Button type="button" size="sm" onClick={onAddNote} className="mt-4">
              <Plus className="h-[14px] w-[14px]" />
              Añadir nota
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 font-heading text-[10px] font-bold uppercase tracking-[0.08em] tabular-nums text-zinc-400">
          <Lock className="h-3 w-3 text-amber-600" />
          <span>
            {internalNotes.length} {internalNotes.length === 1 ? "nota interna" : "notas internas"}
          </span>
        </div>
        <span aria-hidden className="h-px flex-1 bg-zinc-200/70" />
        {canWrite && (
          <Button type="button" size="sm" onClick={onAddNote}>
            <Plus className="h-[14px] w-[14px]" />
            Añadir nota
          </Button>
        )}
      </div>
      <InternalNoteThread
        notes={threadItems}
        currentStaffId={user?.staffId}
        canReply={canWrite}
        onReply={replyToNote}
        renderExtra={(note) => {
          const message = internalNotes.find((m) => m.id === note.id);
          if (!message?.attachments.length) return null;
          return (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {message.attachments.map((att) => (
                <AttachmentChip
                  key={att.id}
                  attachment={att}
                  onOpen={() => onOpenAttachment(message.attachments, att.id)}
                />
              ))}
            </div>
          );
        }}
      />
    </div>
  );
}
