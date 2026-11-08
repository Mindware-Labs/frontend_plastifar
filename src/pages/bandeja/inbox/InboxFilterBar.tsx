import type { EmailBulkAction, EmailListResponse } from "../../../types/api";
import { SelectionBar } from "../SelectionBar";
import { InboxFilterTabs } from "./InboxFilterTabs";
import type { FolderKey, TicketFilter } from "./inboxModel";
import type { useSelectionTransition } from "../../../hooks/useSelectionTransition";

interface InboxFilterBarProps {
  folder: FolderKey;
  ticketFilter: TicketFilter;
  onSelectFilter: (filter: TicketFilter) => void;
  counts: EmailListResponse["counts"] | undefined;
  assignedUnseen: number | undefined;
  transition: ReturnType<typeof useSelectionTransition>;
  canManage: boolean;
  canDelete: boolean;
  busy: boolean;
  onTogglePage: () => void;
  onClearSelection: () => void;
  onBulkAction: (action: EmailBulkAction) => void;
}

/** Hueco bajo la búsqueda: pestañas de filtro o, con algo marcado, la barra de acciones masivas. Enviados no lo usa. */
export function InboxFilterBar({
  folder,
  ticketFilter,
  onSelectFilter,
  counts,
  assignedUnseen,
  transition,
  canManage,
  canDelete,
  busy,
  onTogglePage,
  onClearSelection,
  onBulkAction,
}: InboxFilterBarProps) {
  return (
    <div className={`shrink-0 px-3.5 pb-3 ${folder === "sent" ? "hidden" : ""}`}>
      <div className="grid grid-cols-1 grid-rows-1 h-8 items-center">
        {transition.showTabs && (
          <InboxFilterTabs
            ticketFilter={ticketFilter}
            onSelect={onSelectFilter}
            counts={counts}
            assignedUnseen={assignedUnseen}
            exiting={transition.tabsExiting}
            animateIn={transition.hasExitedOnce}
          />
        )}

        {transition.showSelection && (
          <div
            className="col-start-1 row-start-1 flex h-8 items-center w-full"
            inert={transition.selectionExiting ? true : undefined}
          >
            <SelectionBar
              folder={folder as Exclude<FolderKey, "sent">}
              canManage={canManage}
              canDelete={canDelete}
              count={transition.shownCount}
              pageState={transition.shownPageState}
              busy={busy}
              isExiting={transition.selectionExiting}
              onTogglePage={onTogglePage}
              onClear={onClearSelection}
              onAction={onBulkAction}
            />
          </div>
        )}
      </div>
    </div>
  );
}
