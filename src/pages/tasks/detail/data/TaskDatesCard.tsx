import { Clock } from "lucide-react";
import { formatDateTime } from "../../../../lib/format";
import type { TaskDetail } from "../../../../types/tasks";
import { formatTaskDue, isTaskClosed } from "../taskDetailModel";
import { TaskCard, TaskInfoRow } from "./taskDataParts";

/** Fecha límite, alta, última actualización y, si aplica, cierre o cancelación. */
export function TaskDatesCard({ task }: { task: TaskDetail }) {
  const overdue = task.isOverdue && !isTaskClosed(task.status);

  return (
    <TaskCard icon={Clock} title="Fechas y Plazos">
      <div className="px-4 py-1 divide-y divide-zinc-100 text-[12.5px]">
        <TaskInfoRow label="Fecha límite">
          <span className={`tabular-nums font-medium ${overdue ? "text-brand-red font-semibold" : "text-zinc-900"}`}>
            {formatTaskDue(task.dueDate)}
          </span>
        </TaskInfoRow>

        <TaskInfoRow label="Creada">
          <span className="tabular-nums text-zinc-800 font-medium">{formatDateTime(task.createdAt)}</span>
        </TaskInfoRow>

        <TaskInfoRow label="Última actualización">
          <span className="tabular-nums text-zinc-800 font-medium">{formatDateTime(task.updatedAt)}</span>
        </TaskInfoRow>

        {task.completedAt && (
          <TaskInfoRow label="Completada">
            <span className="tabular-nums text-emerald-800 font-medium">{formatDateTime(task.completedAt)}</span>
          </TaskInfoRow>
        )}

        {task.cancelledAt && (
          <TaskInfoRow label="Cancelada">
            <span className="tabular-nums text-zinc-700 font-medium">{formatDateTime(task.cancelledAt)}</span>
          </TaskInfoRow>
        )}
      </div>
    </TaskCard>
  );
}
