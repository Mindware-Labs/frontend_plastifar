import { FileText } from "lucide-react";
import { DetailCard } from "../../../../components/ui/DetailCard";
import { formatDateTime } from "../../../../lib/format";
import type { TicketAttachmentResponse, TicketMessageResponse } from "../../../../types/api";
import { FormattedTicketBody } from "../../FormattedTicketBody";
import { AttachmentChip } from "../../TicketMessageCard";
import { AlignedClampBody } from "../../../../components/ui/AlignedClampBody";

interface TicketOriginMessageCardProps {
  message: TicketMessageResponse;
  /** Id de la tarjeta de la columna derecha cuyo borde inferior limita la altura. */
  alignToId: string;
  onExpand: () => void;
  onOpenAttachment: (attachments: TicketAttachmentResponse[], attachmentId: number) => void;
}

/** Mensaje de apertura del caso, recortado a la altura de la columna derecha en escritorio. */
export function TicketOriginMessageCard({ message, alignToId, onExpand, onOpenAttachment }: TicketOriginMessageCardProps) {
  return (
    <DetailCard
      icon={FileText}
      title="Descripción Inicial del Caso"
      aside={<span className="text-[11px] text-zinc-400 font-mono tabular-nums max-sm:hidden">{formatDateTime(message.createdAt)}</span>}
    >
      <AlignedClampBody alignToId={alignToId} onExpand={onExpand}>
        <div className="space-y-3">
          <div className="text-[13px] leading-relaxed text-zinc-800">
            <FormattedTicketBody html={message.bodyHtml} text={message.bodyText} />
          </div>

          {message.attachments && message.attachments.length > 0 && (
            <div className="pt-2 border-t border-zinc-100">
              <span className="text-[10.5px] font-heading font-semibold uppercase tracking-wider text-zinc-400 block mb-2">
                Adjuntos incluidos ({message.attachments.length})
              </span>
              <div className="flex flex-wrap gap-2">
                {message.attachments.map((att) => (
                  <AttachmentChip
                    key={att.id}
                    attachment={att}
                    onOpen={() => onOpenAttachment(message.attachments, att.id)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </AlignedClampBody>
    </DetailCard>
  );
}
