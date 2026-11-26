import { PenLine, Trash2 } from "lucide-react";
import { useState } from "react";
import { emailsApi } from "../../api/emails";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { PhoneListControls } from "../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../components/phone-list/PhoneListShell";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "../../components/shadcn/resizable";
import { TooltipProvider } from "../../components/shadcn/tooltip";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog, type ConfirmDialogProps } from "../../components/ui/ConfirmDialog";
import { Pagination } from "../../components/ui/Pagination";
import type { TableSelectionAction } from "../../components/ui/TableSelectionBar";
import { useEmailCounts } from "../../context/useEmailCounts";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePageHotkey } from "../../hooks/usePageHotkey";
import { usePermissions } from "../../hooks/usePermissions";
import { HOTKEYS, clickHotkeyTarget } from "../../lib/hotkeys";
import { useSidePanelMotion } from "../../hooks/useSidePanelMotion";
import type { EmailSummaryResponse } from "../../types/api";
import { EmailDetailPane } from "./EmailDetailPane";
import { countActive } from "./filterCriteria";
import { InboxAlertsButton } from "./inbox/InboxAlertsButton";
import { InboxConversationList } from "./inbox/InboxConversationList";
import { InboxFilterBar } from "./inbox/InboxFilterBar";
import { InboxFiltersSheet } from "./inbox/InboxFiltersSheet";
import { InboxHeaderActions } from "./inbox/InboxHeaderActions";
import { InboxHeaderSummary } from "./inbox/InboxHeaderSummary";
import { InboxListToolbar } from "./inbox/InboxListToolbar";
import { InboxLoadingLayout } from "./inbox/InboxLoadingLayout";
import { FOLDER_META, type FolderKey } from "./inbox/inboxModel";
import { InboxReadingPane } from "./inbox/InboxReadingPane";
import { PhoneInboxTabs } from "./inbox/PhoneInboxTabs";
import { PhoneMailList } from "./inbox/PhoneMailList";
import { useBulkActions } from "./inbox/useBulkActions";
import { useEmptyPaneReveal } from "./inbox/useEmptyPaneReveal";
import { useInboxList } from "./inbox/useInboxList";
import { useInboxSelection } from "./inbox/useInboxSelection";
import { useSelectedEmail } from "./inbox/useSelectedEmail";
import { useSelectionTransition } from "../../hooks/useSelectionTransition";
import { useExitingValue } from "./inbox/useExitingValue";
import { usePhoneBackLayer } from "./inbox/usePhoneBackLayer";
import { useStarOverrides } from "./inbox/useStarOverrides";
import { MailPhoneLayer } from "./MailPhoneLayer";
import { NewEmailComposer } from "./NewEmailComposer";
import { selectionToolsFor } from "./SelectionBar";

interface BandejaPageProps {
  folder: FolderKey;
}

/** Bandeja de correo: lista de la carpeta con filtros y acciones masivas, y el panel de lectura o redacción. */
export function BandejaPage({ folder }: BandejaPageProps) {
  const phone = useIsMobile(639);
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

  // J / K recorren la lista como un clic en la fila; sin conversación abierta, J abre la primera y K la última.
  function openRelative(step: 1 | -1) {
    if (rows.length === 0) return;
    const index = rows.findIndex((row) => row.id === selectedId);
    const target = rows[index === -1 ? (step === 1 ? 0 : rows.length - 1) : index + step];
    if (target) handleOpen(target);
  }

  // Escritorio: en teléfono la lista y la conversación son capas y no hay teclado físico que atender.
  usePageHotkey(HOTKEYS.nextConversation, () => openRelative(1), { enabled: !phone && !composing });
  usePageHotkey(HOTKEYS.prevConversation, () => openRelative(-1), { enabled: !phone && !composing });
  usePageHotkey(HOTKEYS.composeEmail, startCompose, { enabled: !phone && canMailSend && !composing });
  usePageHotkey(HOTKEYS.reply, () => clickHotkeyTarget("reply"), { enabled: !phone && selectedId !== null });

  // En teléfono la conversación y el redactor son capas a pantalla completa: «atrás» las cierra en vez de salir de Bandeja.
  usePhoneBackLayer({
    enabled: phone,
    open: composing || selectedId !== null,
    onDismiss: () => {
      setSelectedId(null);
      setComposing(false);
    },
  });

  // La conversación se queda en pantalla mientras se va, para que salga con su animación y no de golpe.
  const detail = useExitingValue(selectedId, 340);

  if (phone) {
    const bulkActions: TableSelectionAction[] = selectable
      ? selectionToolsFor(folder as Exclude<FolderKey, "sent">, canMailManage, canMailDelete).map((tool) => ({
          key: tool.action,
          label: tool.label,
          icon: <tool.icon className={`h-3.5 w-3.5 ${tool.destructive ? "text-brand-red" : ""}`} />,
          onClick: () => bulk.handleBulk(tool.action),
        }))
      : [];
    const folderTotal = counts?.[folder]?.total ?? data?.total ?? 0;
    const folderUnread = counts?.[folder]?.unread ?? 0;

    return (
      <TooltipProvider>
        <div className="relative flex h-full flex-col">
          <PhoneListShell
            controls={
              <PhoneListControls
                search={list.search}
                onSearch={list.setSearch}
                placeholder="Buscar correos…"
                activeFilters={countActive(list.filters)}
                renderFilters={(close) => (
                  <InboxFiltersSheet
                    folderTitle={meta.title}
                    filters={list.filters}
                    onFiltersChange={list.setFilters}
                    pageSize={list.pageSize}
                    onPageSizeChange={list.setPageSize}
                    total={data?.total}
                    onClose={close}
                  />
                )}
                selection={{
                  count: isSelecting ? selection.checked.size : 0,
                  pageState: selection.pageState,
                  busy: bulk.busy,
                  onTogglePage: selection.togglePage,
                  onClear: selection.clearChecked,
                  actions: bulkActions,
                }}
                trailing={
                  canMailSend ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={startCompose}
                      aria-label="Redactar un correo"
                      title="Redactar un correo"
                      className="!h-10 w-10 shrink-0 !px-0"
                    >
                      <PenLine className="size-[18px]" strokeWidth={2.25} />
                    </Button>
                  ) : null
                }
              />
            }
            header={
              <ModuleHeader
                title={meta.title}
                summary={
                  <span className="min-w-0 truncate text-[12px] tabular-nums text-zinc-500">
                    {data === null
                      ? "Cargando correos…"
                      : folderUnread > 0
                        ? `${folderUnread} sin leer`
                        : `${folderTotal} ${folderTotal === 1 ? "conversación" : "conversaciones"}`}
                  </span>
                }
                action={<InboxAlertsButton />}
              />
            }
            summary={
              folder !== "sent" && data ? (
                <PhoneInboxTabs
                  ticketFilter={ticketFilter}
                  onSelect={setTicketFilter}
                  counts={data.counts}
                  assignedUnseen={counts?.assignedUnseen}
                />
              ) : undefined
            }
            notices={
              folder === "trash" && canMailDelete && trashTotal > 0 ? (
                <button
                  type="button"
                  onClick={bulk.confirmEmptyTrash}
                  disabled={bulk.busy}
                  className="mb-3 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white text-[13px] font-medium text-brand-red shadow-2xs outline-none transition-colors hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 className="size-4" />
                  Vaciar la papelera
                </button>
              ) : undefined
            }
          >
            <PhoneMailList
              loading={list.listLoading}
              pageSize={list.pageSize}
              rows={rows}
              data={data}
              page={list.page}
              unfiltered={list.unfiltered}
              emptyText={meta.emptyText}
              onClearFilters={list.clearSearch}
              starOverrides={stars.starOverrides}
              starPendingIds={stars.starPendingIds}
              checked={selection.checked}
              selectable={selectable}
              onOpen={handleOpen}
              onToggle={selection.toggleChecked}
              onToggleStar={canMailManage ? stars.toggleStar : undefined}
              onPageChange={list.setPage}
              onPageSizeChange={list.setPageSize}
            />
          </PhoneListShell>

          {composeMounted ? (
            <MailPhoneLayer label="Correo nuevo" animateIn={false} ref={composePanelRef}>
              <NewEmailComposer
                panelExiting={composeExiting}
                onSent={() => {
                  snapCompose();
                  setSelectedId(null);
                  setComposing(false);
                  refresh();
                }}
                onCancel={() => setComposing(false)}
              />
            </MailPhoneLayer>
          ) : detail.shown !== null ? (
            <MailPhoneLayer key={`detail-${detail.shown}`} label="Conversación" exiting={detail.exiting}>
              <EmailDetailPane
                emailId={detail.shown}
                starred={stars.starOverrides[detail.shown]}
                onTicketCreated={refresh}
                onMoved={() => {
                  setSelectedId(null);
                  refresh();
                }}
                onSent={() => {
                  setSelectedId(null);
                  refresh();
                }}
                onStarred={(starred) => {
                  stars.overrideStar(detail.shown!, starred);
                  if (folder === "starred" && !starred) setSelectedId(null);
                  refresh();
                }}
                onClose={() => setSelectedId(null)}
              />
            </MailPhoneLayer>
          ) : null}
        </div>

        {confirmation && <ConfirmDialog {...confirmation} onClose={() => setConfirmation(null)} />}
      </TooltipProvider>
    );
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
