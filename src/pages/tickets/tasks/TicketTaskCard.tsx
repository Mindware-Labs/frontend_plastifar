import { ListChecks, RotateCcw, Trash2 } from "lucide-react";
import type { Ref } from "react";
import { Link } from "react-router-dom";
import type { TicketTaskAttachmentResponse, TicketTaskResponse } from "../../../types/api";
import { TaskSlaBadge } from "../../../components/app/TaskSlaBadge";
import { TaskStatusCell } from "../../tasks/taskCells";
import { TaskEvidenceButtons } from "./TaskEvidenceButtons";
import { isTaskPastDue } from "./ticketTasksModel";
import { ticketTaskElementId } from "./useTaskFocus";
import { TaskCardFooter, TaskCompletionSummary, TaskDueTag, TaskStatusToggle } from "./TicketTaskCardParts";

const HEADER_ACTION =
  "inline-flex items-center gap-1 rounded-md border border-zinc-200/80 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-700 shadow-2xs transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 active:scale-95 cursor-pointer disabled:opacity-50";

interface TicketTaskCardProps {
  ref?: Ref<HTMLDivElement>;
  task: TicketTaskResponse;
  currentStaffId: number;
  /** Ticket cerrado: no se reabren tareas. */
  ticketClosed: boolean;
  canEdit: boolean;
  canComment: boolean;
  canDelete: boolean;
  reopening: boolean;
  isCommentsActive: boolean;
  onReopen: () => void;
  onUpdate: () => void;
  onDelete: () => void;
  onToggleComments: () => void;
  onOpenAttachment: (attachment: TicketTaskAttachmentResponse) => void;
}

/** Tarea del ticket: estado, vencimiento, acciones, descripción, evidencias o cierre, y responsables. */
export function TicketTaskCard({
  ref,
  task,
  currentStaffId,
  ticketClosed,
  canEdit,
  canComment,
  canDelete,
  reopening,
  isCommentsActive,
  onReopen,
  onUpdate,
  onDelete,
  onToggleComments,
  onOpenAttachment,
}: TicketTaskCardProps) {
  const isCompleted = task.status === "Completada";
  const reopenDisabled = ticketClosed || reopening;

  return (
    <div
      ref={ref}
      id={ticketTaskElementId(task.id)}
      className={`group rounded-xl border transition-colors duration-150 p-4 ${
        isCompleted ? "border-emerald-200/80 bg-emerald-50/15" : "border-zinc-200 bg-white hover:border-zinc-300 shadow-2xs"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <TaskStatusToggle
            isCompleted={isCompleted}
            canEdit={canEdit}
            reopenDisabled={reopenDisabled}
            onReopen={onReopen}
            onUpdate={onUpdate}
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h4
                className={`font-heading text-[13.5px] font-semibold tracking-tight ${
                  isCompleted ? "text-zinc-500 line-through" : "text-zinc-900"
                }`}
              >
                {task.title}
              </h4>
              <TaskStatusCell status={isCompleted ? "Completada" : task.status} />
              {task.dueDate && <TaskDueTag dueDate={task.dueDate} pastDue={isTaskPastDue(task)} />}
              {task.dueDate && !isTaskPastDue(task) && <TaskSlaBadge {...task} />}
              {task.number && (
                <Link to={`/tareas/${task.id}`} className="text-[11.5px] tabular-nums text-brand-gray hover:underline">
                  {task.number}
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {canEdit &&
            (isCompleted ? (
              <button
                type="button"
                onClick={onReopen}
                disabled={reopenDisabled}
                title="Reabrir esta tarea para continuar trabajando en ella"
                className={HEADER_ACTION}
              >
                <RotateCcw className="size-3 text-zinc-400" />
                <span>{reopening ? "Reabriendo..." : "Reabrir"}</span>
              </button>
            ) : (
              <button type="button" onClick={onUpdate} className={HEADER_ACTION} title="Registrar avance o marcar como completada">
                <ListChecks className="size-3 text-zinc-500" />
                <span>Actualizar</span>
              </button>
            ))}

          {canDelete && (
            <button
              type="button"
              onClick={onDelete}
              title="Eliminar tarea"
              className="flex size-[22px] items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-red-600 transition-colors cursor-pointer active:scale-95"
            >
              <Trash2 className="size-3" />
            </button>
          )}
        </div>
      </div>

      {task.description && (
        <div className="mt-2 ml-7.5">
          <p className="text-[12.5px] leading-relaxed text-zinc-600 whitespace-pre-line">{task.description}</p>
        </div>
      )}

      {!isCompleted && task.attachments.length > 0 && (
        <div className="mt-3 ml-7.5 rounded-lg border border-zinc-200/80 bg-zinc-50/50 p-3">
          <p className="font-heading text-[10.5px] font-bold uppercase tracking-[0.06em] text-zinc-500 mb-1.5">
            Documentos adjuntos ({task.attachments.length})
          </p>
          <TaskEvidenceButtons attachments={task.attachments} onOpen={onOpenAttachment} />
        </div>
      )}

      {isCompleted && <TaskCompletionSummary task={task} onOpenAttachment={onOpenAttachment} />}

      <TaskCardFooter
        task={task}
        isAssignedToMe={task.assignedStaffId === currentStaffId}
        isCommentsActive={isCommentsActive}
        canComment={canComment}
        onToggleComments={onToggleComments}
      />
    </div>
  );
}
