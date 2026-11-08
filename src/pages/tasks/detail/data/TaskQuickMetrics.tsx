import { Clock, Pencil, Tag } from "lucide-react";
import { Avatar } from "../../../../components/ui/Avatar";
import type { TaskDetail } from "../../../../types/tasks";
import { PriorityCell } from "../../../tickets/ticketCells";
import { taskStatusLabel } from "../../taskCells";
import { formatTaskDue, isTaskClosed, taskStatusDotClass } from "../taskDetailModel";
import { TaskMetricTile } from "./taskDataParts";

/** Cuatro métricas de un vistazo: estado, prioridad, fecha límite y responsable. */
export function TaskQuickMetrics({ task, onEdit }: { task: TaskDetail; onEdit: () => void }) {
  const overdue = task.isOverdue && !isTaskClosed(task.status);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
      <TaskMetricTile
        label="Estado"
        aside={<span className={`h-2 w-2 rounded-full ${taskStatusDotClass(task.status)}`} />}
      >
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-heading text-[15px] font-bold text-zinc-900 truncate">
            {taskStatusLabel(task.status)}
          </span>
          {overdue && <span className="text-[11px] font-medium text-red-600 truncate">Vencida</span>}
          {task.completedAt && <span className="text-[11px] font-medium text-emerald-700 truncate">Completada</span>}
        </div>
      </TaskMetricTile>

      <TaskMetricTile label="Prioridad" aside={<Tag className="h-3.5 w-3.5 text-zinc-400" />}>
        <div className="mt-1 flex items-center justify-between">
          <PriorityCell priority={task.priority} />
          <span className="text-[10px] font-heading font-semibold uppercase tracking-wider text-zinc-400">
            {task.origin}
          </span>
        </div>
      </TaskMetricTile>

      <TaskMetricTile label="Fecha límite" aside={<Clock className="h-3.5 w-3.5 text-zinc-400" />}>
        <div className="mt-1 flex items-center justify-between">
          <span
            className={`text-[12px] font-medium tabular-nums truncate ${overdue ? "text-red-700 font-semibold" : "text-zinc-800"}`}
          >
            {formatTaskDue(task.dueDate)}
          </span>
          {overdue ? (
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-red-700">Vencida</span>
          ) : task.dueDate ? (
            <span className="text-[10px] font-heading font-semibold uppercase tracking-wider text-emerald-700">
              A tiempo
            </span>
          ) : null}
        </div>
      </TaskMetricTile>

      <TaskMetricTile
        label="Responsable"
        aside={
          task.canEdit && (
            <button
              type="button"
              onClick={onEdit}
              title="Cambiar responsable"
              className="text-zinc-400 hover:text-zinc-700 transition-colors p-0.5 rounded hover:bg-zinc-100 cursor-pointer"
            >
              <Pencil className="h-3 w-3" />
            </button>
          )
        }
      >
        <div className="mt-1 flex items-center gap-2">
          {task.assignedStaffName ? (
            <>
              <Avatar name={task.assignedStaffName} seed={task.assignedStaffId ?? task.id} size={20} />
              <span className="font-heading text-[13.5px] font-bold text-zinc-900 truncate">
                {task.assignedStaffName}
              </span>
            </>
          ) : (
            <span className="font-heading text-[13.5px] font-bold text-amber-600 italic">Sin asignar</span>
          )}
        </div>
      </TaskMetricTile>
    </div>
  );
}
