import type { TaskAttachment, TaskDetail } from "../../../../types/tasks";
import { TaskActivityCard } from "./TaskActivityCard";
import { TaskClassificationCard } from "./TaskClassificationCard";
import { TaskClientCard } from "./TaskClientCard";
import { TaskDatesCard } from "./TaskDatesCard";
import { TaskInstructionsCard } from "./TaskInstructionsCard";
import { TaskQuickMetrics } from "./TaskQuickMetrics";
import { TaskTicketCard } from "./TaskTicketCard";

interface TaskDataTabProps {
  task: TaskDetail;
  timelineCount: number;
  initialAttachments: TaskAttachment[];
  evidenceAttachments: TaskAttachment[];
  onOpenAttachment: (attachmentId: number) => void;
  onEdit: () => void;
  onShowNotes: () => void;
  onShowTimeline: () => void;
  onExpandInstructions: () => void;
  onTaskChanged: (task: TaskDetail) => void;
}

/** Pestaña Datos: métricas arriba; detalle e instrucciones a la izquierda, cliente, fechas y actividad a la derecha. */
export function TaskDataTab({
  task,
  timelineCount,
  initialAttachments,
  evidenceAttachments,
  onOpenAttachment,
  onEdit,
  onShowNotes,
  onShowTimeline,
  onExpandInstructions,
  onTaskChanged,
}: TaskDataTabProps) {
  return (
    <div className="space-y-3.5">
      <TaskQuickMetrics task={task} onEdit={onEdit} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <div className="lg:col-span-2 space-y-3.5">
          <TaskClassificationCard task={task} onEdit={onEdit} />
          <TaskInstructionsCard
            task={task}
            initialAttachments={initialAttachments}
            evidenceAttachments={evidenceAttachments}
            onOpenAttachment={onOpenAttachment}
            onExpand={onExpandInstructions}
          />
        </div>

        <div className="space-y-3.5">
          <TaskTicketCard task={task} onLinked={onTaskChanged} />
          <TaskClientCard task={task} />
          <TaskDatesCard task={task} />
          <TaskActivityCard
            notesCount={task.comments.length}
            timelineCount={timelineCount}
            onShowNotes={onShowNotes}
            onShowTimeline={onShowTimeline}
          />
        </div>
      </div>
    </div>
  );
}
