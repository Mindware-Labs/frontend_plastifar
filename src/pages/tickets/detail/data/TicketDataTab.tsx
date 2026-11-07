import { formatSlaRemaining } from "../../../../lib/format";
import type { TicketAttachmentResponse, TicketDetailResponse } from "../../../../types/api";
import type { TicketMessageGroups } from "../ticketDetailModel";
import { TicketActivityCard } from "./TicketActivityCard";
import { TicketAttachmentsCard } from "./TicketAttachmentsCard";
import { TicketClassificationCard } from "./TicketClassificationCard";
import { TicketClientCard } from "./TicketClientCard";
import { TicketOriginMessageCard } from "./TicketOriginMessageCard";
import { TicketQuickMetrics } from "./TicketQuickMetrics";
import { TicketSlaCard } from "./TicketSlaCard";
import { TicketWatchersCard } from "./TicketWatchersCard";

const ACTIVITY_CARD_ID = "ticket-activity-summary-card";

interface TicketDataTabProps {
  ticket: TicketDetailResponse;
  messages: TicketMessageGroups;
  sla: ReturnType<typeof formatSlaRemaining>;
  departmentLabel: string | null | undefined;
  recipientEmail: string | null;
  tasksCount: number;
  timelineCount: number;
  onAssign?: () => void;
  onEditClassification?: () => void;
  onShowConversation: () => void;
  onShowTasks: () => void;
  onShowNotes: () => void;
  onShowTimeline: () => void;
  onOpenAttachment: (attachments: TicketAttachmentResponse[], attachmentId: number) => void;
}

/** Pestaña Datos: métricas arriba y una grilla 2/3 (caso) + 1/3 (cliente, SLA, actividad). */
export function TicketDataTab(props: TicketDataTabProps) {
  const { ticket, messages, sla } = props;

  return (
    <div className="space-y-3.5">
      <TicketQuickMetrics ticket={ticket} sla={sla} onAssign={props.onAssign} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <div className="lg:col-span-2 space-y-3.5">
          <TicketClassificationCard
            ticket={ticket}
            departmentLabel={props.departmentLabel}
            onEdit={props.onEditClassification}
          />
          {messages.originMessage && (
            <TicketOriginMessageCard
              message={messages.originMessage}
              alignToId={ACTIVITY_CARD_ID}
              onExpand={props.onShowConversation}
              onOpenAttachment={props.onOpenAttachment}
            />
          )}
          {ticket.attachments.length > 0 && (
            <TicketAttachmentsCard attachments={ticket.attachments} onOpenAttachment={props.onOpenAttachment} />
          )}
          {ticket.watchers.length > 0 && <TicketWatchersCard watchers={ticket.watchers} />}
        </div>

        <div className="space-y-3.5">
          <TicketClientCard ticket={ticket} recipientEmail={props.recipientEmail} />
          <TicketSlaCard ticket={ticket} sla={sla} />
          <TicketActivityCard
            id={ACTIVITY_CARD_ID}
            messagesCount={messages.clientThread.length}
            tasksCount={props.tasksCount}
            notesCount={messages.internalNotes.length}
            timelineCount={props.timelineCount}
            onShowMessages={props.onShowConversation}
            onShowTasks={props.onShowTasks}
            onShowNotes={props.onShowNotes}
            onShowTimeline={props.onShowTimeline}
          />
        </div>
      </div>
    </div>
  );
}
