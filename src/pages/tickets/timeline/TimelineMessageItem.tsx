import { Lock, Mail, Send, User, type LucideIcon } from "lucide-react";
import { NoteBody } from "../../../components/notes/NoteBody";
import type { TicketAttachmentResponse, TicketDetailResponse, TicketMessageResponse } from "../../../types/api";
import { FormattedTicketBody } from "../FormattedTicketBody";
import { AttachmentChip } from "../TicketMessageCard";
import { messagePresentation, type MessageIconKey } from "./timelineModel";
import { TimelineNode, TimelineNodeHeader } from "./TimelineNode";

const MESSAGE_ICONS: Record<MessageIconKey, LucideIcon> = { user: User, lock: Lock, send: Send, mail: Mail };

interface TimelineMessageItemProps {
  message: TicketMessageResponse;
  stepNumber: number;
  ticket: TicketDetailResponse;
  originLabel: string;
  onOpenAttachment: (attachments: TicketAttachmentResponse[], attachmentId: number) => void;
}

/** Mensaje del hilo o nota interna, con su cuerpo y adjuntos; el de origen dice quién lo registró. */
export function TimelineMessageItem({ message, stepNumber, ticket, originLabel, onOpenAttachment }: TimelineMessageItemProps) {
  const look = messagePresentation(message, ticket, originLabel);
  const Icon = MESSAGE_ICONS[look.icon];
  const showRegisteredBy = look.isOrigin && (ticket.createdByStaffName || ticket.channel.toLowerCase() === "manual");

  return (
    <TimelineNode nodeStyle={look.nodeStyle} icon={<Icon className="size-3.5" strokeWidth={2.25} />} cardClass={look.cardClass}>
      <TimelineNodeHeader
        stepNumber={stepNumber}
        name={look.author}
        badgeTone={look.badgeTone}
        badgeLabel={look.badgeLabel}
        createdAt={message.createdAt}
        extra={
          showRegisteredBy && (
            <span className="text-[11.5px] text-zinc-500 font-normal">
              · {ticket.createdByStaffName ? `Registrado por ${ticket.createdByStaffName}` : "Alta manual"}
            </span>
          )
        }
      />

      <div className="mt-2 text-[12.5px] leading-relaxed text-zinc-800">
        {message.direction.toLowerCase() === "interna" && message.bodyText ? (
          <NoteBody text={message.bodyText} />
        ) : (
          <FormattedTicketBody text={message.bodyText} html={message.bodyHtml} />
        )}
      </div>

      {message.attachments.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-zinc-100/90 pt-2.5">
          {message.attachments.map((attachment) => (
            <AttachmentChip
              key={attachment.id}
              attachment={attachment}
              onOpen={() => onOpenAttachment(message.attachments, attachment.id)}
            />
          ))}
        </div>
      )}
    </TimelineNode>
  );
}
