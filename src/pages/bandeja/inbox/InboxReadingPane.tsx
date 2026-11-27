import type { RefObject } from "react";
import type { EmailListResponse } from "../../../types/api";
import { EmailDetailPane } from "../EmailDetailPane";
import { InboxTriageEmptyState } from "../InboxTriageEmptyState";
import { MailReadingPaneShell } from "../MailReadingPaneShell";
import { NewEmailComposer } from "../NewEmailComposer";
import type { FolderKey, TicketFilter } from "./inboxModel";

interface InboxReadingPaneProps {
  folder: FolderKey;
  data: EmailListResponse;
  selectedId: number | null;
  /** Estrella optimista de la conversación abierta, si la hay. */
  starOverride: boolean | undefined;
  composeMounted: boolean;
  composeExiting: boolean;
  composePanelRef: RefObject<HTMLDivElement | null>;
  emptyPaneReveal: boolean;
  canCompose: boolean;
  ticketFilter: TicketFilter;
  onComposerSent: () => void;
  onComposerCancel: () => void;
  onCompose: () => void;
  onTicketCreated: () => void;
  onMoved: () => void;
  onDetailSent: () => void;
  onStarred: (starred: boolean) => void;
  onCloseDetail: () => void;
  onSelectTicketFilter: (filter: TicketFilter) => void;
}

/** Panel derecho: el redactor, la conversación abierta o, sin nada abierto, el resumen de la bandeja. */
export function InboxReadingPane({
  folder,
  data,
  selectedId,
  starOverride,
  composeMounted,
  composeExiting,
  composePanelRef,
  emptyPaneReveal,
  canCompose,
  ticketFilter,
  onComposerSent,
  onComposerCancel,
  onCompose,
  onTicketCreated,
  onMoved,
  onDetailSent,
  onStarred,
  onCloseDetail,
  onSelectTicketFilter,
}: InboxReadingPaneProps) {
  return (
    <MailReadingPaneShell
      key={selectedId != null ? `detail-${selectedId}` : "reading-pane"}
      animate={composeMounted || !selectedId}
    >
      {composeMounted ? (
        <div
          ref={composePanelRef}
          aria-hidden={composeExiting}
          className={`flex h-full w-full flex-1 min-h-0 flex-col overflow-hidden bg-white ${
            composeExiting ? "pointer-events-none" : ""
          }`}
        >
          <NewEmailComposer panelExiting={composeExiting} onSent={onComposerSent} onCancel={onComposerCancel} />
        </div>
      ) : selectedId ? (
        <EmailDetailPane
          emailId={selectedId}
          starred={starOverride}
          onTicketCreated={onTicketCreated}
          onMoved={onMoved}
          onSent={onDetailSent}
          onStarred={onStarred}
          onClose={onCloseDetail}
        />
      ) : (
        <div className={`flex h-full w-full flex-1 min-h-0 flex-col ${emptyPaneReveal ? "animate-plf-receipt-in" : ""}`}>
          <InboxTriageEmptyState
            folder={folder}
            counts={data.counts}
            folderCounts={data.folderCounts}
            canCompose={canCompose}
            onCompose={onCompose}
            onSelectTicketFilter={onSelectTicketFilter}
            activeTicketFilter={ticketFilter}
          />
        </div>
      )}
    </MailReadingPaneShell>
  );
}
