import type { Ref } from "react";
import { useAuth } from "../../../../context/useAuth";
import { useReceipts } from "../../../../context/useReceipts";
import type { TicketStaffOptionResponse, TicketTaskCommentResponse, TicketTaskResponse } from "../../../../types/api";
import { TaskCommentsAside, type TaskCommentsAsideHandle } from "../../TaskCommentsAside";
import { TicketTasksTab } from "../../TicketTasksTab";
import type { LatestTaskComment } from "../useTaskCommentsPanel";
import type { TicketPermissions } from "../useTicketPermissions";

interface TicketTasksPanelProps {
  ticketId: number;
  isClosed: boolean;
  assignableStaff: TicketStaffOptionResponse[];
  permissions: Pick<TicketPermissions, "canCreateTask" | "canEditTask" | "canCommentTask" | "canDeleteTask" | "canEditOwnTask" | "canCommentOwnTask">;
  activeTask: TicketTaskResponse | null;
  latestAddedComment: LatestTaskComment | null;
  commentsAsideRef: Ref<TaskCommentsAsideHandle>;
  onToggleComments: (task: TicketTaskResponse) => void;
  onCloseComments: () => void;
  onCommentAdded: (taskId: number, comment: TicketTaskCommentResponse) => void;
  onTasksCountChanged: (count: number) => void;
  refreshTicket: () => Promise<void>;
}

/** Pestaña Tareas con el panel de comentarios de la tarea abierta a la derecha. */
export function TicketTasksPanel({
  ticketId,
  isClosed,
  assignableStaff,
  permissions,
  activeTask,
  latestAddedComment,
  commentsAsideRef,
  onToggleComments,
  onCloseComments,
  onCommentAdded,
  onTasksCountChanged,
  refreshTicket,
}: TicketTasksPanelProps) {
  const { user } = useAuth();
  const receipts = useReceipts();
  const currentStaffId = user?.staffId ?? 0;

  return (
    // El contenedor es siempre el mismo: cambiar de flex a bloque al cerrar el panel hacía saltar la lista (colapso de márgenes).
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-0">
      <div className="min-w-0 flex-1">
        <TicketTasksTab
          ticketId={ticketId}
          isClosed={isClosed}
          assignableStaff={assignableStaff}
          currentStaffId={currentStaffId}
          canCreateTask={permissions.canCreateTask}
          canEditTask={permissions.canEditTask}
          canCommentTask={permissions.canCommentTask}
          canDeleteTask={permissions.canDeleteTask}
          canEditOwnTask={permissions.canEditOwnTask}
          canCommentOwnTask={permissions.canCommentOwnTask}
          onTasksCountChanged={onTasksCountChanged}
          activeCommentsTaskId={activeTask?.id}
          onToggleTaskComments={onToggleComments}
          latestAddedComment={latestAddedComment}
          onActivity={() => void refreshTicket()}
        />
      </div>

      {activeTask && (
        <TaskCommentsAside
          ref={commentsAsideRef}
          key={`task-comments-${activeTask.id}`}
          ticketId={ticketId}
          task={activeTask}
          currentStaffId={currentStaffId}
          currentStaffName={[user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Usuario"}
          canComment={
            permissions.canCommentTask ||
            (permissions.canCommentOwnTask && activeTask.assignedStaffId === currentStaffId)
          }
          onClose={onCloseComments}
          onCommentAdded={(taskId, newComment) => {
            onCommentAdded(taskId, newComment);
            receipts.done({ action: "comentar-tarea", title: "Comentario añadido", detail: activeTask.title });
            void refreshTicket();
          }}
          className="w-full shrink-0 lg:ml-6 lg:w-[360px] lg:sticky lg:top-2 self-start"
        />
      )}
    </div>
  );
}
