import { ListFilter, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { SegmentedFilter } from "../../components/ui/SegmentedFilter";
import { TicketTasksSkeleton } from "../../components/ui/Skeleton";
import { Toast } from "../../components/ui/Toast";
import type { TicketStaffOptionResponse, TicketTaskCommentResponse, TicketTaskResponse } from "../../types/api";
import { CompleteTaskModal } from "./CompleteTaskModal";
import { CreateTaskModal } from "./CreateTaskModal";
import { TicketTaskCard } from "./tasks/TicketTaskCard";
import { TicketTasksEmpty } from "./tasks/TicketTasksEmpty";
import { taskFilterCounts, visibleTasks, type TaskFilter } from "./tasks/ticketTasksModel";
import { useTaskListFlip } from "./tasks/useTaskListFlip";
import { useTicketTasks } from "./tasks/useTicketTasks";

interface TicketTasksTabProps {
  ticketId: number;
  /** Cerrado no admite tareas nuevas ni reabrir; las que quedaron abiertas sí se pueden completar. */
  isClosed: boolean;
  assignableStaff: TicketStaffOptionResponse[];
  currentStaffId: number;
  canCreateTask: boolean;
  canEditTask: boolean;
  canCommentTask: boolean;
  canDeleteTask: boolean;
  /** Sobre las tareas asignadas a quien mira, aunque el ticket sea de otro departamento o de solo lectura. */
  canEditOwnTask?: boolean;
  canCommentOwnTask?: boolean;
  onTasksCountChanged?: (count: number) => void;
  activeCommentsTaskId?: number | null;
  onToggleTaskComments?: (task: TicketTaskResponse) => void;
  latestAddedComment?: { taskId: number; comment: TicketTaskCommentResponse } | null;
  /** Se avisa tras crear, completar, reabrir o eliminar una tarea, para que el historial se refresque. */
  onActivity?: () => void;
}

/** Tareas del ticket con filtros por estado, alta, avance, reapertura, borrado y acceso a sus comentarios. */
export function TicketTasksTab({
  ticketId,
  isClosed,
  assignableStaff,
  currentStaffId,
  canCreateTask,
  canEditTask,
  canCommentTask,
  canDeleteTask,
  canEditOwnTask = false,
  canCommentOwnTask = false,
  onTasksCountChanged,
  activeCommentsTaskId,
  onToggleTaskComments,
  latestAddedComment,
  onActivity,
}: TicketTasksTabProps) {
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [taskToComplete, setTaskToComplete] = useState<TicketTaskResponse | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<TicketTaskResponse | null>(null);

  const data = useTicketTasks({ ticketId, latestAddedComment, onTasksCountChanged, onActivity });
  const { tasks } = data;
  const registerItem = useTaskListFlip(activeCommentsTaskId, tasks, filter);

  const counts = taskFilterCounts(tasks, currentStaffId);
  const shown = visibleTasks(tasks, filter, currentStaffId, activeCommentsTaskId);

  return (
    <div className="mt-3.5 space-y-3.5">
      <div className="flex items-center justify-between gap-2 sm:flex-wrap sm:gap-3">
        {/* En teléfono el filtro y el alta comparten fila; si no cabe, el filtro se desplaza de lado. */}
        <div className="no-scrollbar min-w-0 overflow-x-auto sm:max-w-full">
          <SegmentedFilter
            aria-label="Filtro de tareas"
            value={filter}
            onChange={setFilter}
            className="w-max"
            items={[
              { key: "all", label: "Todas", count: counts.all },
              { key: "pending", label: "Pendientes", count: counts.pending },
              {
                key: "completed",
                label: (
                  <>
                    <span className="sm:hidden">Hechas</span>
                    <span className="max-sm:hidden">Completadas</span>
                  </>
                ),
                count: counts.completed,
              },
              {
                key: "mine",
                label: (
                  <>
                    <span className="sm:hidden">Mías</span>
                    <span className="max-sm:hidden">Mis tareas</span>
                  </>
                ),
                count: counts.mine,
              },
            ]}
          />
        </div>

        {canCreateTask && (
          <Button
            type="button"
            size="sm"
            onClick={() => setShowCreateModal(true)}
            disabled={isClosed}
            aria-label="Nueva tarea"
            title={isClosed ? "No se pueden crear tareas en un ticket cerrado." : "Nueva tarea"}
            className="shrink-0 max-sm:w-8 max-sm:px-0"
          >
            <Plus className="h-[14px] w-[14px]" />
            <span className="max-sm:hidden">Nueva tarea</span>
          </Button>
        )}
      </div>

      {data.loading ? (
        <TicketTasksSkeleton />
      ) : data.error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-[13px] text-red-700">{data.error}</div>
      ) : tasks.length === 0 ? (
        <TicketTasksEmpty canCreate={!isClosed && canCreateTask} onCreate={() => setShowCreateModal(true)} />
      ) : shown.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white">
          <EmptyResult
            icon={ListFilter}
            message="Ninguna tarea coincide con la categoría seleccionada."
            onClear={() => setFilter("all")}
            clearLabel="Ver todas"
          />
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map((task) => (
            <TicketTaskCard
              key={task.id}
              ref={registerItem(task.id)}
              task={task}
              currentStaffId={currentStaffId}
              ticketClosed={isClosed}
              canEdit={canEditTask || (canEditOwnTask && task.assignedStaffId === currentStaffId)}
              canComment={canCommentTask || (canCommentOwnTask && task.assignedStaffId === currentStaffId)}
              canDelete={canDeleteTask}
              reopening={data.reopeningId === task.id}
              isCommentsActive={activeCommentsTaskId === task.id}
              onReopen={() => void data.reopenTask(task.id)}
              onUpdate={() => setTaskToComplete(task)}
              onDelete={() => setTaskToDelete(task)}
              onToggleComments={() => onToggleTaskComments?.(task)}
              onOpenAttachment={(attachment) => void data.openEvidence(task.id, attachment)}
            />
          ))}
        </div>
      )}

      <CreateTaskModal
        open={showCreateModal && canCreateTask}
        onClose={() => setShowCreateModal(false)}
        onCreate={data.createTask}
        assignableStaff={assignableStaff}
        currentStaffId={currentStaffId}
      />

      <CompleteTaskModal
        ticketId={ticketId}
        task={taskToComplete}
        open={Boolean(taskToComplete)}
        onClose={() => setTaskToComplete(null)}
        onComplete={data.completeTask}
        onProgressSaved={data.progressSaved}
      />

      {taskToDelete && (
        <ConfirmDialog
          tone="danger"
          icon={Trash2}
          title="Eliminar tarea"
          description={
            <>
              Se eliminará la tarea <strong className="font-semibold text-ink">{taskToDelete.title}</strong> y sus
              comentarios y evidencias asociadas. Esta acción no se puede deshacer.
            </>
          }
          confirmLabel="Eliminar"
          cancelLabel="Cancelar"
          onConfirm={() => data.deleteTask(taskToDelete)}
          onClose={() => setTaskToDelete(null)}
        />
      )}

      <Toast message={data.toastError} variant="error" onDismiss={data.dismissToast} />
    </div>
  );
}
