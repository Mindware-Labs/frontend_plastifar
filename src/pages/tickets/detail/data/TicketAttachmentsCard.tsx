import { Eye, FileText, Paperclip } from "lucide-react";
import { DetailCard } from "../../../../components/ui/DetailCard";
import { formatBytes } from "../../../../lib/format";
import type { TicketAttachmentResponse } from "../../../../types/api";

interface TicketAttachmentsCardProps {
  attachments: TicketAttachmentResponse[];
  onOpenAttachment: (attachments: TicketAttachmentResponse[], attachmentId: number) => void;
}

export function TicketAttachmentsCard({ attachments, onOpenAttachment }: TicketAttachmentsCardProps) {
  return (
    <DetailCard icon={Paperclip} title={`Adjuntos del Ticket (${attachments.length})`}>
      <div className="divide-y divide-zinc-100/80 px-4 py-1">
        {attachments.map((att) => (
          <button
            key={att.id}
            type="button"
            onClick={() => onOpenAttachment(attachments, att.id)}
            title={`Abrir ${att.fileName}`}
            className="group flex w-full cursor-pointer items-center justify-between gap-3 py-2 text-left outline-none transition-colors hover:text-brand-red focus-visible:ring-2 focus-visible:ring-brand-red/25"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-zinc-100 text-zinc-500 transition-colors group-hover:bg-brand-red/10 group-hover:text-brand-red">
                <FileText className="size-3.5" strokeWidth={2.25} />
              </span>
              <span className="truncate text-[12.5px] font-medium text-zinc-700 group-hover:text-zinc-900">
                {att.fileName}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2 font-heading text-[11px] font-bold tabular-nums text-zinc-400">
              <span>{formatBytes(att.sizeBytes)}</span>
              <Eye className="size-3.5 text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          </button>
        ))}
      </div>
    </DetailCard>
  );
}
