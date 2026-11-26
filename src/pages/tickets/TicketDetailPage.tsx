import { useCallback, useEffect, useMemo, useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { useParams } from "react-router-dom";
import { ticketsApi } from "../../api/tickets";
import { NavToggleClaim } from "../../components/app/HeaderNavToggle";
import { ReturnToOriginBanner } from "../../components/app/ReturnToOriginBanner";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePageHotkey } from "../../hooks/usePageHotkey";
import { TicketDetailSkeleton } from "../../components/ui/Skeleton";
import { useDynamicBreadcrumb } from "../../context/useBreadcrumb";
import { departmentPath } from "../../lib/departments";
import { formatSlaRemaining } from "../../lib/format";
import { HOTKEYS } from "../../lib/hotkeys";
import { prefetchActiveSlaPolicies } from "../../lib/useActiveSlaPolicies";
import type { TicketAttachmentResponse, TicketCreateOptionsResponse } from "../../types/api";
import { AttachmentPreviewModal } from "../bandeja/AttachmentPreviewModal";
import { TicketDataTab } from "./detail/data/TicketDataTab";
import { TicketAssignModal } from "./detail/modals/TicketAssignModal";
import { TicketEditModal } from "./detail/modals/TicketEditModal";
import { TicketNoteModal } from "./detail/modals/TicketNoteModal";
import { TicketReplyComposer } from "./detail/reply/TicketReplyComposer";
import { useTicketReply } from "./detail/reply/useTicketReply";
import { getAvailableTransitions } from "./detail/status/ticketTransitions";
import { TicketUpdateStatusModal } from "./detail/status/TicketUpdateStatusModal";
import { TicketConversationTab } from "./detail/tabs/TicketConversationTab";
import { TicketNotesTab } from "./detail/tabs/TicketNotesTab";
import { TicketTasksPanel } from "./detail/tabs/TicketTasksPanel";
import {
  buildTicketTimeline,
  getTicketRecipientEmail,
  getTicketStatusFlags,
  splitTicketMessages,
} from "./detail/ticketDetailModel";
import { TicketDetailError } from "./detail/TicketDetailError";
import { TicketDetailHeader, TicketHeaderBadges } from "./detail/TicketDetailHeader";
import { TicketSubjectBar } from "./detail/TicketSubjectBar";
import { useAssignableStaff } from "./detail/useAssignableStaff";
import { useDepartmentTree } from "./detail/useDepartmentTree";
import { useTaskCommentsPanel } from "./detail/useTaskCommentsPanel";
import { useTicketDetailData } from "./detail/useTicketDetailData";
import { useTicketDetailTab } from "./detail/useTicketDetailTab";
import { useTicketEnterMotion } from "./detail/useTicketEnterMotion";
import { useTicketPermissions } from "./detail/useTicketPermissions";
import { parseTicketDetailId } from "./ticketLegacy";
import { TicketFormDocumentView } from "./TicketFormDocumentView";
import { TicketFormsTab, type RegisteredFormItem } from "./TicketFormsTab";
import { TicketTimelineSheet, type TicketDetailTab } from "./TicketTimelineSheet";

type TicketDialog = "note" | "status" | "assign" | "edit";

interface AttachmentPreview {
  attachments: TicketAttachmentResponse[];
  index: number;
}

/** Ficha del ticket: compone cabecera, pestañas, compositor de respuesta y diálogos; la lógica vive en `./detail`. */
export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const ticketId = parseTicketDetailId(id);
  const enterMotion = useTicketEnterMotion();
  const phone = useIsMobile(639);
  const { ticket, loading, error, refreshTicket, tasksCount, setTasksCount, openTasksCount } =
    useTicketDetailData(ticketId);
  const permissions = useTicketPermissions(ticket);
  const [activeTab, setActiveTab] = useTicketDetailTab();
  const {
    activeTask: activeCommentsTask,
    latestAddedComment,
    asideRef: commentsAsideRef,
    toggle: toggleTaskComments,
    close: closeTaskComments,
    addComment: addTaskComment,
  } = useTaskCommentsPanel();
  const recipientEmail = getTicketRecipientEmail(ticket);
  const { panelRef: replyPanelRef, ...reply } = useTicketReply({
    ticket,
    ticketId,
    recipientEmail,
    activeTab,
    refreshTicket,
  });
  const { assignableStaff, reloadAssignableStaff } = useAssignableStaff(ticketId, { id: ticket?.departmentId, name: ticket?.departmentName });
  const { tree: departmentTree, reload: reloadDepartmentTree } = useDepartmentTree();
  const [editCatalogs, setEditCatalogs] = useState<TicketCreateOptionsResponse | null>(null);
  const [dialog, setDialog] = useState<TicketDialog | null>(null);
  const [showTimeline, setShowTimeline] = useState(false);
  const [preview, setPreview] = useState<AttachmentPreview | null>(null);
  const [hasForms, setHasForms] = useState<boolean | null>(null);
  const [viewingDocumentForm, setViewingDocumentForm] = useState<RegisteredFormItem | null>(null);

  useDynamicBreadcrumb(ticket?.number ?? null);

  // La ficha de edición abre con las políticas SLA ya cargadas.
  useEffect(() => {
    prefetchActiveSlaPolicies();
  }, []);

  useHotkeys(HOTKEYS.close.keys, () => setViewingDocumentForm(null), {
    enabled: viewingDocumentForm !== null,
    enableOnFormTags: true,
    description: HOTKEYS.close.description,
  });

  const messages = useMemo(() => (ticket ? splitTicketMessages(ticket.messages) : null), [ticket]);
  const timeline = useMemo(() => (ticket ? buildTicketTimeline(ticket) : []), [ticket]);

  // Ir a cualquier pestaña salvo Tareas cierra el panel de comentarios de tarea.
  const selectTab = useCallback(
    (tab: TicketDetailTab) => {
      setActiveTab(tab);
      if (tab !== "tareas") closeTaskComments();
    },
    [setActiveTab, closeTaskComments],
  );

  const openAttachment = (attachments: TicketAttachmentResponse[], attachmentId: number) => {
    const index = attachments.findIndex((a) => a.id === attachmentId);
    if (index >= 0) setPreview({ attachments, index });
  };

  // Atajos de la ficha: mismas condiciones que los botones que reemplazan.
  const hotkeysReady = ticket != null && viewingDocumentForm === null;
  usePageHotkey(
    HOTKEYS.ticketReply,
    () => {
      selectTab("conversacion");
      reply.open();
    },
    { enabled: hotkeysReady && permissions.canReplyTicket && !reply.composerMounted },
  );
  usePageHotkey(HOTKEYS.ticketNote, () => setDialog("note"), { enabled: hotkeysReady && permissions.canEditTicket });
  usePageHotkey(HOTKEYS.ticketStatus, () => setDialog("status"), {
    enabled: hotkeysReady && getAvailableTransitions(ticket.status).length > 0 && permissions.canUpdateStatus,
  });
  usePageHotkey(HOTKEYS.ticketEdit, () => setDialog("edit"), {
    enabled: hotkeysReady && !getTicketStatusFlags(ticket.status).isClosed && permissions.canEditTicket,
  });

  if (loading) {
    return (
      <>
        <NavToggleClaim />
        <TicketDetailSkeleton />
      </>
    );
  }
  if (error || !ticket || !messages) return <TicketDetailError message={error} />;

  const closeDialog = () => setDialog(null);
  const sla = formatSlaRemaining(ticket.resolutionDueAt, Boolean(ticket.pausedAt), ticket.status, ticket.closedAt);
  const flags = getTicketStatusFlags(ticket.status);
  const hasTransitions = getAvailableTransitions(ticket.status).length > 0;
  const canChangeStatus = hasTransitions && permissions.canUpdateStatus;
  const departmentLabel = departmentPath(departmentTree ?? [], ticket.departmentId) ?? ticket.departmentName;
  const isFormsTab = activeTab === "formularios" || activeTab === "reclamacion";
  const composerMounted = reply.composerMounted;

  return (
    <div
      className={`flex min-h-0 flex-1 flex-col overflow-hidden print:block print:h-auto print:min-h-0 print:overflow-visible ${
        enterMotion ? "animate-plf-side-panel-in motion-reduce:animate-none" : ""
      }`}
    >
      {reply.sensitiveDialog}
      {viewingDocumentForm ? (
        <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden animate-plf-receipt-in print:block print:h-auto print:min-h-0 print:overflow-visible print:animate-none">
          <TicketFormDocumentView form={viewingDocumentForm} onBack={() => setViewingDocumentForm(null)} />
        </div>
      ) : (
        <>
          {/* En teléfono, mientras se redacta la respuesta, el editor usa toda la pantalla: sin cabecera ni pestañas. */}
          {phone && composerMounted ? (
            <NavToggleClaim />
          ) : (
            <TicketDetailHeader
              ticket={ticket}
              flags={flags}
              readOnly={permissions.readOnly}
              activeTab={activeTab}
              counts={{
                conversation: messages.clientThread.length,
                tasks: tasksCount,
                notes: messages.internalNotes.length,
                timeline: timeline.length,
              }}
              forms={{ visible: permissions.canReadForms, hasForms }}
              onSelectTab={selectTab}
              onShowTimeline={() => setShowTimeline(true)}
              onUpdateStatus={canChangeStatus ? () => setDialog("status") : undefined}
              terminal={!hasTransitions}
            />
          )}

          {/* Al responder, el compositor ocupa todo el contenedor sin dejar ver el asunto ni las pestañas. */}
          <div
            className={`flex-1 min-h-0 pr-0.5 ${
              composerMounted ? "relative flex flex-col overflow-hidden pb-3 pt-2" : "overflow-y-auto pb-8"
            }`}
          >
            <TicketSubjectBar
              ticket={ticket}
              hidden={composerMounted}
              reveal={reply.conversationReveal}
              badges={<TicketHeaderBadges ticket={ticket} flags={flags} readOnly={permissions.readOnly} channel={ticket.channel} />}
            />

            <div
              className={`mt-3.5 transition-all duration-200 ${isFormsTab ? "w-full" : "mx-auto max-w-6xl"} ${
                composerMounted ? "hidden" : ""
              }`}
            >
              <div key={activeTab} className="animate-plf-apple-tab">
                {activeTab === "datos" && (
                  <TicketDataTab
                    ticket={ticket}
                    messages={messages}
                    sla={sla}
                    departmentLabel={departmentLabel}
                    recipientEmail={recipientEmail}
                    tasksCount={tasksCount}
                    timelineCount={timeline.length}
                    onAssign={ticket.status !== "Cancelado" ? () => setDialog("assign") : undefined}
                    onEditClassification={
                      !flags.isClosed && permissions.canEditTicket ? () => setDialog("edit") : undefined
                    }
                    onShowConversation={() => selectTab("conversacion")}
                    onShowTasks={() => selectTab("tareas")}
                    onShowNotes={() => selectTab("notas")}
                    onShowTimeline={() => setShowTimeline(true)}
                    onOpenAttachment={openAttachment}
                  />
                )}

                {permissions.canReadForms && (
                  <div className={isFormsTab ? "block" : "hidden"}>
                    <TicketFormsTab
                      ticket={ticket}
                      onHasFormsChanged={setHasForms}
                      onTicketStatusChanged={refreshTicket}
                      onViewDocument={setViewingDocumentForm}
                    />
                  </div>
                )}

                {activeTab === "conversacion" && (
                  <TicketConversationTab
                    ticket={ticket}
                    clientThread={messages.clientThread}
                    recipientEmail={recipientEmail}
                    onReply={permissions.canReplyTicket ? reply.open : undefined}
                    onOpenAttachment={openAttachment}
                  />
                )}

                <div className={activeTab === "tareas" ? "block" : "hidden"}>
                  <TicketTasksPanel
                    ticketId={ticket.id}
                    isClosed={flags.isClosed || flags.isSolucionado}
                    assignableStaff={assignableStaff}
                    ticketDepartmentId={ticket.departmentId}
                    ticketDepartmentName={ticket.departmentName}
                    permissions={permissions}
                    activeTask={activeCommentsTask}
                    latestAddedComment={latestAddedComment}
                    commentsAsideRef={commentsAsideRef}
                    onToggleComments={toggleTaskComments}
                    onCloseComments={closeTaskComments}
                    onCommentAdded={addTaskComment}
                    onTasksCountChanged={setTasksCount}
                    refreshTicket={refreshTicket}
                  />
                </div>

                {activeTab === "notas" && (
                  <TicketNotesTab
                    ticketId={ticket.id}
                    ticketNumber={ticket.number}
                    internalNotes={messages.internalNotes}
                    canWrite={permissions.canEditTicket}
                    onAddNote={() => setDialog("note")}
                    onOpenAttachment={openAttachment}
                    refreshTicket={refreshTicket}
                  />
                )}
              </div>
            </div>

            {composerMounted && <TicketReplyComposer ticket={ticket} reply={reply} panelRef={replyPanelRef} />}
          </div>
        </>
      )}

      <TicketNoteModal
        open={dialog === "note" && permissions.canEditTicket}
        ticketId={ticket.id}
        ticketNumber={ticket.number}
        onClose={closeDialog}
        refreshTicket={refreshTicket}
      />

      {dialog === "status" && (
        <TicketUpdateStatusModal
          ticket={ticket}
          openTasksCount={openTasksCount}
          recipientEmail={recipientEmail}
          onClose={closeDialog}
          refreshTicket={refreshTicket}
        />
      )}

      {dialog === "assign" && (
        <TicketAssignModal
          ticket={ticket}
          assignableStaff={assignableStaff}
          reloadAssignableStaff={reloadAssignableStaff}
          onClose={closeDialog}
          refreshTicket={refreshTicket}
        />
      )}

      {dialog === "edit" && (
        <TicketEditModal
          ticket={ticket}
          catalogs={editCatalogs}
          onCatalogsLoaded={setEditCatalogs}
          departmentTree={departmentTree}
          reloadDepartmentTree={reloadDepartmentTree}
          onClose={closeDialog}
          refreshTicket={refreshTicket}
        />
      )}

      {/* El mismo visor de la bandeja: se ve dentro y, si hace falta, se descarga desde ahí. */}
      {preview && ticketId != null && (
        <AttachmentPreviewModal
          sourceId={ticketId}
          loadLink={(attachmentId, download) => ticketsApi.attachmentLink(ticketId, attachmentId, download)}
          attachments={preview.attachments}
          index={preview.index}
          onIndexChange={(index) => setPreview({ ...preview, index })}
          onClose={() => setPreview(null)}
        />
      )}

      {showTimeline && (
        <TicketTimelineSheet
          ticket={ticket}
          timeline={timeline}
          onOpenAttachment={openAttachment}
          onClose={() => setShowTimeline(false)}
          onSelectTab={setActiveTab}
        />
      )}

      {ticketId != null && <ReturnToOriginBanner ticketId={ticketId} />}
    </div>
  );
}
