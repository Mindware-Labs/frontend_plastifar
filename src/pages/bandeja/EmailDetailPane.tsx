import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { emailsApi } from "../../api/emails";
import { Separator } from "../../components/shadcn/separator";
import { Alert } from "../../components/ui/Alert";
import { MailReadingPaneSkeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/useAuth";
import { useReceipts } from "../../context/useReceipts";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermissions } from "../../hooks/usePermissions";
import type { EmailAttachmentResponse, EmailNoteResponse } from "../../types/api";
import { AttachmentPreviewModal } from "./AttachmentPreviewModal";
import { ComposerSendSuccessLayer } from "./ComposerSendSuccessLayer";
import type { ConversationNotesHandle } from "./ConversationNotes";
import { AddNotePanel } from "./notes/AddNotePanel";
import { EmailAttachmentList, EmailBody } from "./detail/EmailContent";
import {
  CreateTaskFromEmail,
  CreateTicketFromEmail,
  DangerousAttachmentDialog,
  DeleteForeverDialog,
} from "./detail/EmailDetailDialogs";
import { EmailDetailToolbar, type EmailDetailToolbarProps } from "./detail/EmailDetailToolbar";
import { EmailHeader } from "./detail/EmailHeader";
import { EmailReplyComposer } from "./detail/EmailReplyComposer";
import { PhoneConversationActions } from "./detail/PhoneConversationActions";
import { PhoneConversationStrip, PhoneEmailTopBar } from "./detail/PhoneEmailTopBar";
import { ComposerOpeners, ThreadHistory } from "./detail/ThreadHistory";
import { ThreadMessageView } from "./detail/ThreadMessageView";
import { useComposingPresence } from "./detail/useComposingPresence";
import { useEmailActions } from "./detail/useEmailActions";
import { useEmailDetail } from "./detail/useEmailDetail";
import { useEmailReplyComposer } from "./detail/useEmailReplyComposer";
import { useThreadView } from "./detail/useThreadView";

/** Qué adjunto se está mirando: puede ser del correo o de una respuesta nuestra. */
interface PreviewTarget {
  emailId: number;
  attachments: EmailAttachmentResponse[];
  index: number;
}

interface EmailDetailPaneProps {
  emailId: number;
  /** Estado de destacado sincronizado desde la lista para evitar recargas. */
  starred?: boolean;
  /** Avisa al panel de la lista para que refresque (el correo puede salir del filtro actual). */
  onTicketCreated: () => void;
  /** El correo cambió de carpeta: ya no pertenece a la vista actual. */
  onMoved: () => void;
  /** Tras enviar respuesta o reenvío y completar la confirmación visual. */
  onSent?: () => void;
  /** El correo cambió su estado de destacado. */
  onStarred?: (starred: boolean) => void;
  /** Cierra el panel y deja la lista sin selección. */
  onClose: () => void;
}

/** Panel de lectura de un correo: compone barra, cabecera, cuerpo, hilo y compositor desde `./detail`. El cuerpo externo siempre va por EmailBodyFrame, nunca inyectado. */
export function EmailDetailPane({ emailId, starred: starredProp, onTicketCreated, onMoved, onSent, onStarred, onClose }: EmailDetailPaneProps) {
  const navigate = useNavigate();
  const phone = useIsMobile(639);
  const receipts = useReceipts();
  const { user } = useAuth();
  const permissions = usePermissions();
  const canCreateTask = permissions.can("tasks.create");
  const canMailSend = permissions.can("mail.send");
  const canMailManage = permissions.can("mail.manage");
  const canMailDelete = permissions.can("mail.delete");
  const canSeeLinkedTasks = permissions.can("tasks.read") || canCreateTask || permissions.can("tasks.edit");

  const detail = useEmailDetail(emailId, canSeeLinkedTasks);
  const { email, setEmail } = detail;
  const actions = useEmailActions({ email, setEmail, starredProp, onMoved, onStarred });
  const thread = useThreadView(emailId, email?.thread);
  const { recipients, inputRefs: recipientInputRefs, setPanelNode, ...composer } = useEmailReplyComposer({
    email,
    emailId,
    user,
    canMailSend,
    setEmail,
    onSent,
  });
  const composers = useComposingPresence(emailId, user?.staffId, composer.isOpen);

  const [creatingTicket, setCreatingTicket] = useState(false);
  const [creatingTask, setCreatingTask] = useState(false);
  const [justCreatedTicketId, setJustCreatedTicketId] = useState<number | null>(null);
  const [justCreatedTaskId, setJustCreatedTaskId] = useState<number | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [dangerousToDownload, setDangerousToDownload] = useState<EmailAttachmentResponse | null>(null);
  const [preview, setPreview] = useState<PreviewTarget | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const conversationNotesRef = useRef<ConversationNotesHandle>(null);
  const handleNoteAdded = useCallback((note: EmailNoteResponse) => {
    conversationNotesRef.current?.appendNote(note);
  }, []);

  /** Un archivo peligroso no se abre en el visor: pasa por el aviso de descarga. */
  const openAttachment = (target: PreviewTarget) => {
    const attachment = target.attachments[target.index];
    if (attachment.dangerous) setDangerousToDownload(attachment);
    else setPreview(target);
  };

  if (detail.error) {
    return (
      <div className="p-6">
        <Alert variant="error">{detail.error}</Alert>
      </div>
    );
  }
  // El esqueleto solo asoma si la carga tarda: lo normal es que el correo entre directo y completo.
  if (!email || !detail.ready) {
    return (
      <div className="flex h-full min-h-0 flex-col animate-plf-pane-wait">
        <MailReadingPaneSkeleton />
      </div>
    );
  }

  const displayName = email.fromName ?? email.fromEmail;
  // El correo abierto ya se ve completo arriba: en la tira va el resto de la conversación.
  const others = (email.thread ?? []).filter((message) => message.id !== email.id);
  const openMessage = (email.thread ?? []).find((message) => message.id === thread.openMessageId) ?? null;
  const successPayload = composer.successPayload;

  const toolbarProps: EmailDetailToolbarProps = {
    email,
    isStarred: starredProp ?? email.starred,
    permissions: { manage: canMailManage, delete: canMailDelete, seeLinkedTasks: canSeeLinkedTasks, createTask: canCreateTask },
    actions: { moving: actions.moving, starring: actions.starring, exporting: actions.exporting },
    onToggleStar: () => void actions.toggleStar(),
    onMove: (kind) => void actions.move(kind),
    onDeleteForever: () => setConfirmingDelete(true),
    onAssigned: (staffId, name) => setEmail({ ...email, assignedStaffId: staffId, assignedStaffName: name }),
    onNoteAdded: handleNoteAdded,
    ticket: {
      justCreated: justCreatedTicketId !== null && justCreatedTicketId === email.ticketId,
      creating: creatingTicket,
      onSettled: () => setJustCreatedTicketId(null),
      onCreate: () => setCreatingTicket(true),
    },
    tasks: {
      items: detail.linkedTasks,
      justCreatedId: justCreatedTaskId,
      creating: creatingTask,
      onSettled: () => setJustCreatedTaskId(null),
      onCreate: () => setCreatingTask(true),
    },
    exportMenu: {
      notesCount: detail.notesCount,
      open: exportOpen,
      onOpenChange: setExportOpen,
      onExport: (includeNotes) => void actions.exportConversation(includeNotes),
    },
    onClose,
  };

  const header = (
    <EmailHeader
      email={email}
      displayName={displayName}
      notesRef={conversationNotesRef}
      onNotesCountChange={detail.setNotesCount}
      initialNotes={detail.notes ?? undefined}
      composers={composers}
    />
  );

  const successLayer = successPayload && (
    <ComposerSendSuccessLayer
      kind={successPayload.kind}
      title={successPayload.title}
      detail={successPayload.detail}
      subject={successPayload.subject}
      attachmentsCount={successPayload.attachmentsCount}
      exiting={composer.successExiting}
      fillPanel
    />
  );

  const replyComposer = composer.panelMounted && !successPayload && (
    <EmailReplyComposer
      composer={composer}
      recipients={recipients}
      inputRefs={recipientInputRefs}
      panelRef={setPanelNode}
      email={email}
      replyAll={email.otherRecipients ?? []}
    />
  );

  const threadMessage = openMessage && (
    <ThreadMessageView
      key={openMessage.id}
      message={openMessage}
      fetchedBody={thread.bodies[openMessage.id]}
      ticketId={email.ticketId}
      canRetrySend={canMailSend}
      retrying={actions.retrying}
      onRetrySend={(messageId) => void actions.retry(messageId)}
      onRetryBody={thread.retryBody}
      onOpenAttachment={(attachments, index) => openAttachment({ emailId: openMessage.id, attachments, index })}
      onClose={thread.closeMessage}
    />
  );

  const attachmentList = (
    <EmailAttachmentList
      attachments={email.attachments}
      onOpen={(index) => openAttachment({ emailId: email.id, attachments: email.attachments, index })}
    />
  );

  const notePanel = canMailManage && <AddNotePanel emailId={email.id} onNoteAdded={handleNoteAdded} />;

  const history = (
    <ThreadHistory
      messages={others}
      openMessageId={thread.openMessageId}
      expanded={thread.historyExpanded}
      onToggleExpanded={thread.toggleHistory}
      onToggleMessage={thread.toggleMessage}
    />
  );

  const openers = canMailSend && (
    <ComposerOpeners outbound={email.direction === "Outbound"} senderLabel={displayName} onOpen={composer.open} />
  );

  const overlays = (
    <>
      {confirmingDelete && (
        <DeleteForeverDialog
          displayName={displayName}
          onConfirm={async () => {
            await emailsApi.remove(email.id);
            receipts.done({ action: "eliminar", title: "Eliminado definitivamente", detail: displayName });
            onMoved();
          }}
          onClose={() => setConfirmingDelete(false)}
        />
      )}

      {dangerousToDownload && (
        <DangerousAttachmentDialog
          attachment={dangerousToDownload}
          onConfirm={async () => {
            await actions.downloadDangerous(dangerousToDownload);
            setDangerousToDownload(null);
          }}
          onClose={() => setDangerousToDownload(null)}
        />
      )}

      {preview && (
        <AttachmentPreviewModal
          sourceId={preview.emailId}
          loadLink={(attachmentId, download) => emailsApi.attachmentLink(preview.emailId, attachmentId, download)}
          attachments={preview.attachments}
          index={preview.index}
          onIndexChange={(index) => setPreview({ ...preview, index })}
          onClose={() => setPreview(null)}
        />
      )}

      {creatingTicket && (
        <CreateTicketFromEmail
          email={email}
          onClose={() => setCreatingTicket(false)}
          onCreated={(created) => {
            setEmail({ ...email, ticketId: created.id });
            setJustCreatedTicketId(created.id);
            onTicketCreated();
            setCreatingTicket(false);
            navigate(`/tickets/${created.id}`);
            receipts.done({ action: "crear-ticket", title: "Ticket creado", detail: `${created.code} · ${created.subject}` });
          }}
        />
      )}

      {creatingTask && (
        <CreateTaskFromEmail
          email={email}
          onClose={() => setCreatingTask(false)}
          onSaved={(task) => {
            setCreatingTask(false);
            setJustCreatedTaskId(task.id);
            detail.refreshLinkedTasks();
            receipts.done({ action: "crear-tarea", title: "Tarea creada", detail: `${task.number} · ${task.title}` });
          }}
        />
      )}
    </>
  );

  // Teléfono: una sola columna que se desplaza, con la barra arriba y Responder, Reenviar y Nota siempre a la vista abajo.
  if (phone) {
    return (
      <div className="relative flex h-full w-full flex-1 min-h-0 flex-col overflow-hidden bg-white">
        {composer.sensitiveDialog}
        {successLayer}

        <PhoneEmailTopBar {...toolbarProps} />

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {header}
          <PhoneConversationStrip {...toolbarProps} />
          <EmailBody email={email} frameInert={exportOpen} fit />
          {attachmentList}
          <Separator className="bg-zinc-100" />
          <div className="px-4 py-2">{history}</div>
        </div>

        {(canMailSend || canMailManage) && (
          <div className="shrink-0 border-t border-line bg-white px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]">
            <PhoneConversationActions
              emailId={email.id}
              canNote={canMailManage}
              canReply={canMailSend}
              outbound={email.direction === "Outbound"}
              senderLabel={displayName}
              onOpenComposer={composer.open}
              onNoteAdded={handleNoteAdded}
            />
          </div>
        )}

        {threadMessage}
        {replyComposer}
        {overlays}
      </div>
    );
  }

  // La entrada se hace aquí, con el correo ya completo, y no en el marco del panel: así no se posa y luego se reacomoda.
  return (
    <div className="relative flex h-full w-full flex-1 min-h-0 flex-col overflow-hidden bg-white animate-plf-receipt-in">
      {composer.sensitiveDialog}
      {successLayer}

      <EmailDetailToolbar {...toolbarProps} />

      <Separator className="bg-zinc-100" />
      {header}
      <Separator className="bg-zinc-100" />

      {/* Columna: los avisos ocupan lo suyo y el cuerpo se queda con el resto, sin desbordar sobre el pie. */}
      <div className={`relative flex min-h-0 flex-1 flex-col ${composer.detailReveal ? "animate-plf-receipt-in" : ""}`}>
        {replyComposer}
        {threadMessage}

        <EmailBody email={email} frameInert={exportOpen} />
        {attachmentList}

        {notePanel}

        <Separator className="bg-zinc-100" />

        <div className="shrink-0 px-4 py-2">
          {history}
          {openers}
        </div>
      </div>

      {overlays}
    </div>
  );
}
