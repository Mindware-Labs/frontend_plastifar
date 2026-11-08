import { useState } from "react";
import { emailsApi } from "../../api/emails";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "../../components/shadcn/resizable";
import { TooltipProvider } from "../../components/shadcn/tooltip";
import { ConfirmDialog, type ConfirmDialogProps } from "../../components/ui/ConfirmDialog";
import { Pagination } from "../../components/ui/Pagination";
import { useEmailCounts } from "../../context/useEmailCounts";
import { usePermissions } from "../../hooks/usePermissions";
import { useSidePanelMotion } from "../../hooks/useSidePanelMotion";
import type { EmailSummaryResponse } from "../../types/api";
import { InboxConversationList } from "./inbox/InboxConversationList";
import { InboxFilterBar } from "./inbox/InboxFilterBar";
import { InboxHeaderActions } from "./inbox/InboxHeaderActions";
import { InboxHeaderSummary } from "./inbox/InboxHeaderSummary";
import { InboxListToolbar } from "./inbox/InboxListToolbar";
import { InboxLoadingLayout } from "./inbox/InboxLoadingLayout";
import { FOLDER_META, type FolderKey } from "./inbox/inboxModel";
import { InboxReadingPane } from "./inbox/InboxReadingPane";
import { useBulkActions } from "./inbox/useBulkActions";
import { useEmptyPaneReveal } from "./inbox/useEmptyPaneReveal";
import { useInboxList } from "./inbox/useInboxList";
import { useInboxSelection } from "./inbox/useInboxSelection";
import { useSelectedEmail } from "./inbox/useSelectedEmail";
import { useSelectionTransition } from "../../hooks/useSelectionTransition";
import { useStarOverrides } from "./inbox/useStarOverrides";

interface BandejaPageProps {
  folder: FolderKey;
}

/** Bandeja de correo: lista de la carpeta con filtros y acciones masivas, y el panel de lectura o redacción. */
export function BandejaPage({ folder }: BandejaPageProps) {
  const { can } = usePermissions();
  const canMailSend = can("mail.send");
  const canMailManage = can("mail.manage");
  const canMailDelete = can("mail.delete");
  const { counts } = useEmailCounts();
  const meta = FOLDER_META[folder];
  const selectable = folder !== "sent";

  const [composing, setComposing] = useState(false);
  // Si se pierde el permiso de enviar, el redactor no queda abierto.
  if (!canMailSend && composing) setComposing(false);
  const {
    mounted: composeMounted,
    exiting: composeExiting,
    ref: composePanelRef,
    snap: snapCompose,
  } = useSidePanelMotion<HTMLDivElement>(composing);
  const [emptyPaneReveal, revealEmptyPane] = useEmptyPaneReveal();
  const [confirmation, setConfirmation] = useState<Omit<ConfirmDialogProps, "onClose"> | null>(null);

  const list = useInboxList(folder);
  const { data, rows, refresh, ticketFilter, setTicketFilter } = list;
  const [selectedId, setSelectedId] = useSelectedEmail();
  const stars = useStarOverrides({ rows, folder, selectedId, setSelectedId, refresh });
  const selection = useInboxSelection(rows, confirmation !== null);
  const isSelecting = selectable && selection.checked.size > 0;
  const transition = useSelectionTransition(isSelecting, selection.checked.size, selection.pageState);

  const trashTotal = counts?.trash.total ?? data?.total ?? 0;
  const bulk = useBulkActions({
    folder,
    selectedId,
    setSelectedId,
    checked: selection.checked,
    setChecked: selection.setChecked,
    refresh,
    setConfirmation,
    trashTotal,
  });

  const startCompose = () => {
    setSelectedId(null);
    setComposing(true);
  };

  // Abrir una conversacion la marca leida, y si se la acaban de asignar, tambien "vista".
  function handleOpen(email: EmailSummaryResponse) {
    if (composing) setComposing(false);
    setSelectedId(email.id);

    if (email.unread) {
      emailsApi
        .markRead(email.id)
        .then(() => refresh())
        .catch(() => undefined);
    }

    if (email.assignedUnseen) {
      emailsApi
        .markAssignmentSeen(email.id)
        .then(() => refresh())
        .catch(() => undefined);
    }
  }

  return (
    <TooltipProvider>
      <div className="flex h-full flex-col">
        <ModuleHeader
          title={meta.title}
          summary={
            <InboxHeaderSummary
              folder={folder}
              folderTitle={meta.title}
              data={data}
              folderTotal={counts?.[folder]?.total ?? data?.total ?? 0}
              folderUnread={counts?.[folder]?.unread ?? 0}
              assignedUnseen={counts?.assignedUnseen}
              ticketFilter={ticketFilter}
              onSelectFilter={setTicketFilter}
            />
          }
          action={
            <InboxHeaderActions
              showEmptyTrash={folder === "trash" && canMailDelete}
              emptyTrashDisabled={trashTotal === 0 || bulk.busy}
              onEmptyTrash={bulk.confirmEmptyTrash}
              canCompose={canMailSend}
              onCompose={startCompose}
            />
          }
        />

        {data === null ? (
          <InboxLoadingLayout />
        ) : (
          <div className="min-h-0 flex-1">
            <ResizablePanelGroup className="h-full rounded-xl border border-zinc-200/80 bg-white shadow-2xs overflow-hidden">
              <ResizablePanel defaultSize="26%" minSize="20%" maxSize="45%" className="flex flex-col">
                <InboxListToolbar
                  search={list.search}
                  onSearchChange={list.setSearch}
                  filters={list.filters}
                  onFiltersChange={list.setFilters}
                  onClear={list.clearSearch}
                />

                <InboxFilterBar
                  folder={folder}
                  ticketFilter={ticketFilter}
                  onSelectFilter={setTicketFilter}
                  counts={data.counts}
                  assignedUnseen={counts?.assignedUnseen}
                  transition={transition}
                  canManage={canMailManage}
                  canDelete={canMailDelete}
                  busy={bulk.busy}
                  onTogglePage={selection.togglePage}
                  onClearSelection={selection.clearChecked}
                  onBulkAction={bulk.handleBulk}
                />

                <InboxConversationList
                  loading={list.listLoading}
                  pageSize={list.pageSize}
                  rows={rows}
                  unfiltered={list.unfiltered}
                  emptyText={meta.emptyText}
                  onClearFilters={list.clearSearch}
                  starOverrides={stars.starOverrides}
                  starPendingIds={stars.starPendingIds}
                  selectedId={selectedId}
                  checked={selection.checked}
                  selectable={selectable}
                  onOpen={handleOpen}
                  onToggle={selection.toggleChecked}
                  onToggleStar={canMailManage ? stars.toggleStar : undefined}
                />

                {data.total > 0 && (
                  <div className="shrink-0 border-t border-zinc-200/80 bg-zinc-50 px-3">
                    <Pagination
                      layout="panel"
                      page={list.page}
                      pageSize={list.pageSize}
                      total={data.total}
                      totalPages={data.totalPages}
                      onPageChange={list.setPage}
                      onPageSizeChange={list.setPageSize}
                      noun="conversaciones"
                      nounSingular="conversación"
                    />
                  </div>
                )}
              </ResizablePanel>

              <ResizableHandle withHandle className="bg-zinc-200/80 hover:bg-zinc-300" />

              <ResizablePanel minSize="35%" className="flex h-full min-h-0 flex-col overflow-hidden">
                <InboxReadingPane
                  folder={folder}
                  data={data}
                  selectedId={selectedId}
                  starOverride={selectedId != null ? stars.starOverrides[selectedId] : undefined}
                  composeMounted={composeMounted}
                  composeExiting={composeExiting}
                  composePanelRef={composePanelRef}
                  emptyPaneReveal={emptyPaneReveal}
                  canCompose={canMailSend}
                  ticketFilter={ticketFilter}
                  onComposerSent={() => {
                    snapCompose();
                    setSelectedId(null);
                    setComposing(false);
                    revealEmptyPane();
                    refresh();
                  }}
                  onComposerCancel={() => setComposing(false)}
                  onCompose={startCompose}
                  onTicketCreated={refresh}
                  onMoved={() => {
                    // Un correo movido a otra carpeta ya no pertenece a esta vista: se cierra el panel de lectura.
                    setSelectedId(null);
                    refresh();
                  }}
                  onDetailSent={() => {
                    setSelectedId(null);
                    revealEmptyPane();
                    refresh();
                  }}
                  onStarred={(starred) => {
                    if (selectedId != null) stars.overrideStar(selectedId, starred);
                    if (folder === "starred" && !starred) setSelectedId(null);
                    refresh();
                  }}
                  onCloseDetail={() => setSelectedId(null)}
                  onSelectTicketFilter={setTicketFilter}
                />
              </ResizablePanel>
            </ResizablePanelGroup>
          </div>
        )}
      </div>

      {confirmation && <ConfirmDialog {...confirmation} onClose={() => setConfirmation(null)} />}
    </TooltipProvider>
  );
}
