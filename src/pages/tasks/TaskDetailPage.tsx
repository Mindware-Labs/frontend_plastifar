import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { tasksApi } from "../../api/tasks";
import { NavToggleClaim } from "../../components/app/HeaderNavToggle";
import { TaskDetailSkeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/useAuth";
import { usePermissions } from "../../hooks/usePermissions";
import type { TaskAttachment } from "../../types/tasks";
import { AttachmentPreviewModal } from "../bandeja/AttachmentPreviewModal";
import { TaskDataTab } from "./detail/data/TaskDataTab";
import { TaskActionModals } from "./detail/modals/TaskActionModals";
import { TaskInstructionsModal } from "./detail/modals/TaskInstructionsModal";
import { TaskNoteModal } from "./detail/modals/TaskNoteModal";
import { TaskFormsPanel } from "./detail/tabs/TaskFormsPanel";
import { TaskNotesTab } from "./detail/tabs/TaskNotesTab";
import { InvalidTaskId, TaskLoadError } from "./detail/TaskDetailFallback";
import { TaskDetailHeader, TaskHeaderBadges } from "./detail/TaskDetailHeader";
import { buildTaskTimeline, canReadTaskForms, isTaskFormsTab, type TaskAction } from "./detail/taskDetailModel";
import { TaskSubjectBar } from "./detail/TaskSubjectBar";
import { useTaskDetailData } from "./detail/useTaskDetailData";
import { useTaskDetailTab } from "./detail/useTaskDetailTab";
import { useTaskDocumentView } from "./detail/useTaskDocumentView";
import { useTaskFormTicket } from "./detail/useTaskFormTicket";
import { attachmentsByKind, mapSeguimientoAttachmentsToComments } from "./taskAttachments";
import { TaskFormDocumentView } from "./TaskFormDocumentView";
import { TaskTimelineSheet } from "./TaskTimelineSheet";

/** Ficha de una tarea: datos, notas internas y formularios PF-FOR, con sus acciones y diálogos. */
export function TaskDetailPage() {
  const params = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { can } = usePermissions();
  const id = Number(params.id);

  const { task, setTask, loading, error, load } = useTaskDetailData(id);
  const [activeTab, setActiveTab] = useTaskDetailTab();
  const canReadForms = task ? canReadTaskForms(can, task.departmentId) : false;
  const { formTicket, formTicketError, refreshFormTicket } = useTaskFormTicket({ id, task, setTask, canReadForms });
  const [viewingDocumentForm, setViewingDocumentForm] = useTaskDocumentView();
  const [preview, setPreview] = useState<{ attachments: TaskAttachment[]; index: number } | null>(null);
  const [hasForms, setHasForms] = useState<boolean | null>(null);
  const [action, setAction] = useState<TaskAction | null>(null);
  const [showTimeline, setShowTimeline] = useState(false);
  const [showFullInstructions, setShowFullInstructions] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);

  const backToList = () => navigate("/tareas");
  if (!Number.isFinite(id)) return <InvalidTaskId onBack={backToList} />;
  if (loading) {
    return (
      <>
        <NavToggleClaim />
        <TaskDetailSkeleton />
      </>
    );
  }
  if (error || !task) return <TaskLoadError error={error} onRetry={() => void load()} onBack={backToList} />;

  const timeline = buildTaskTimeline(task);
  const initialAttachments = attachmentsByKind(task.attachments, "Inicial");
  const evidenceAttachments = attachmentsByKind(task.attachments, "Evidencia");
  const noteAttachments = mapSeguimientoAttachmentsToComments(task.comments, task.attachments);
  const formsTabActive = isTaskFormsTab(activeTab);
  // Las flechas del visor recorren los adjuntos del mismo tipo que el abierto.
  const openAttachmentById = (attachmentId: number) => {
    const kind = task.attachments.find((a) => a.id === attachmentId)?.kind;
    if (!kind) return;
    const attachments = attachmentsByKind(task.attachments, kind);
    setPreview({ attachments, index: attachments.findIndex((a) => a.id === attachmentId) });
  };
  const reloadTask = () => load({ silent: true });
  const forceRefreshForms = () => void refreshFormTicket({ force: true });

  return (
    <div className={`flex min-h-0 flex-1 flex-col overflow-hidden ${viewingDocumentForm ? "-mx-3 -mb-3 lg:-mx-4 lg:-mb-3.5 print:m-0" : ""}`}>
      {viewingDocumentForm ? (
        <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden animate-plf-receipt-in">
          <TaskFormDocumentView
            form={viewingDocumentForm}
            taskNumber={task.number}
            onBack={() => setViewingDocumentForm(null)}
          />
        </div>
      ) : (
        <>
          <TaskDetailHeader
            task={task}
            timelineCount={timeline.length}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            canReadForms={canReadForms}
            hasForms={hasForms}
            onOpenTimeline={() => setShowTimeline(true)}
            onAction={setAction}
          />

          <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 pb-8">
            <TaskSubjectBar task={task} badges={<TaskHeaderBadges task={task} showOrigin />} />

            <div className={`mt-3.5 transition-all duration-200 ${formsTabActive ? "w-full" : "mx-auto max-w-6xl"}`}>
              <div key={activeTab} className="animate-plf-apple-tab">
                {activeTab === "datos" && (
                  <TaskDataTab
                    onTaskChanged={setTask}
                    task={task}
                    timelineCount={timeline.length}
                    initialAttachments={initialAttachments}
                    evidenceAttachments={evidenceAttachments}
                    onOpenAttachment={openAttachmentById}
                    onEdit={() => setAction("edit")}
                    onShowNotes={() => setActiveTab("notas")}
                    onShowTimeline={() => setShowTimeline(true)}
                    onExpandInstructions={() => setShowFullInstructions(true)}
                  />
                )}

                {canReadForms && (
                  <TaskFormsPanel
                    task={task}
                    visible={formsTabActive}
                    formTicket={formTicket}
                    error={formTicketError}
                    onRetry={forceRefreshForms}
                    onHasFormsChanged={setHasForms}
                    onFormsChanged={() => {
                      forceRefreshForms();
                      void reloadTask();
                    }}
                    onViewDocument={setViewingDocumentForm}
                  />
                )}

                {activeTab === "notas" && (
                  <TaskNotesTab
                    task={task}
                    currentStaffId={user?.staffId}
                    noteAttachments={noteAttachments}
                    onAddNote={() => setShowNoteModal(true)}
                    onOpenAttachment={openAttachmentById}
                    reloadTask={reloadTask}
                  />
                )}
              </div>
            </div>
          </div>
        </>
      )}

      <TaskActionModals
        task={task}
        action={action}
        onClose={() => setAction(null)}
        onTaskSaved={setTask}
        onLinkedTicketChanged={forceRefreshForms}
      />

      {showNoteModal && (
        <TaskNoteModal
          taskId={task.id}
          taskNumber={task.number}
          onClose={() => setShowNoteModal(false)}
          onTaskUpdated={setTask}
          reloadTask={reloadTask}
        />
      )}

      {showFullInstructions && (
        <TaskInstructionsModal
          task={task}
          attachments={initialAttachments}
          onOpenAttachment={openAttachmentById}
          onClose={() => setShowFullInstructions(false)}
        />
      )}

      {/* Va después de las instrucciones para quedar por encima cuando se abre desde ellas. */}
      {preview && (
        <AttachmentPreviewModal
          sourceId={task.id}
          loadLink={(attachmentId, download) => tasksApi.attachmentLink(task.id, attachmentId, download)}
          attachments={preview.attachments}
          index={preview.index}
          onIndexChange={(index) => setPreview({ ...preview, index })}
          onClose={() => setPreview(null)}
        />
      )}

      {showTimeline && (
        <TaskTimelineSheet
          task={task}
          timeline={timeline}
          onClose={() => setShowTimeline(false)}
          onSelectTab={setActiveTab}
        />
      )}
    </div>
  );
}
