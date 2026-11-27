import { Calendar, Check, CheckCircle2, ChevronRight, MessageSquare } from "lucide-react";
import { Avatar } from "../../../components/ui/Avatar";
import { formatDateTime } from "../../../lib/format";
import type { TicketTaskAttachmentResponse, TicketTaskResponse } from "../../../types/api";
import { TaskEvidenceButtons } from "./TaskEvidenceButtons";
import { commentsLabel, commentsToggleTitle, formatShortDate } from "./ticketTasksModel";

const CHECK_BASE = "flex size-4 shrink-0 items-center justify-center rounded-[4px] shadow-2xs";
const CHECKED = `${CHECK_BASE} bg-emerald-600 border border-emerald-600 text-white`;
const UNCHECKED = `${CHECK_BASE} border-2 border-zinc-300 bg-white`;

interface TaskStatusToggleProps {
  isCompleted: boolean;
  canEdit: boolean;
  reopenDisabled: boolean;
  onReopen: () => void;
  onUpdate: () => void;
}

/** Casilla de estado: completada reabre; pendiente abre el registro de avance. Sin permiso es solo indicador. */
export function TaskStatusToggle({ isCompleted, canEdit, reopenDisabled, onReopen, onUpdate }: TaskStatusToggleProps) {
  if (isCompleted) {
    return canEdit ? (
      <button
        type="button"
        onClick={onReopen}
        disabled={reopenDisabled}
        title="Tarea completada. Haz clic para reabrir"
        className={`${CHECKED} transition-all active:scale-90 cursor-pointer`}
      >
        <Check className="size-2.5 stroke-[2.75]" />
      </button>
    ) : (
      <span aria-hidden className={CHECKED}>
        <Check className="size-2.5 stroke-[2.75]" />
      </span>
    );
  }
  return canEdit ? (
    <button
      type="button"
      onClick={onUpdate}
      title="Registrar avance o completar la tarea"
      aria-label="Actualizar tarea"
      className={`${UNCHECKED} transition-all hover:border-zinc-500 hover:bg-zinc-50 cursor-pointer active:scale-90`}
    />
  ) : (
    <span aria-hidden className={UNCHECKED} />
  );
}

/** Fecha límite; en rojo y como «Venció» si ya pasó. */
export function TaskDueTag({ dueDate, pastDue }: { dueDate: string; pastDue: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium tabular-nums ${
        pastDue ? "border border-red-200 bg-red-50/80 text-brand-red font-semibold" : "border border-zinc-200/80 bg-zinc-50 text-zinc-600"
      }`}
      title={`Fecha límite: ${formatDateTime(dueDate)}`}
    >
      <Calendar className="size-3" />
      <span>{pastDue ? "Venció:" : "Vence:"}</span>
      <span className="font-semibold">{formatShortDate(dueDate)}</span>
    </span>
  );
}

interface TaskCompletionSummaryProps {
  task: TicketTaskResponse;
  onOpenAttachment: (attachment: TicketTaskAttachmentResponse) => void;
}

/** Quién y cuándo la completó, el comentario de cierre y las evidencias. */
export function TaskCompletionSummary({ task, onOpenAttachment }: TaskCompletionSummaryProps) {
  return (
    <div className="mt-3 ml-7.5 rounded-lg border border-emerald-200/80 bg-white p-3 space-y-2">
      <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-emerald-800">
        <CheckCircle2 className="size-3.5 text-emerald-600" />
        <span>
          Completada por <strong className="font-semibold">{task.completedByStaffName ?? "Colaborador"}</strong>
          {task.completedAt && ` el ${formatDateTime(task.completedAt)}`}
        </span>
      </div>

      {task.completionComment && (
        <div className="rounded-md border border-zinc-200/80 bg-zinc-50/80 p-2.5 text-[12px] text-zinc-700 leading-relaxed">
          &ldquo;{task.completionComment}&rdquo;
        </div>
      )}

      {task.attachments.length > 0 && (
        <div className="pt-1">
          <p className="font-heading text-[10.5px] font-bold uppercase tracking-[0.06em] text-zinc-500 mb-1.5">
            Archivos adjuntos ({task.attachments.length})
          </p>
          <TaskEvidenceButtons attachments={task.attachments} onOpen={onOpenAttachment} />
        </div>
      )}
    </div>
  );
}

const PILL = "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11.5px]";

interface TaskCardFooterProps {
  task: TicketTaskResponse;
  isAssignedToMe: boolean;
  isCommentsActive: boolean;
  canComment: boolean;
  onToggleComments: () => void;
}

/** Asignada a, creada por y el acceso al panel de comentarios. */
export function TaskCardFooter({ task, isAssignedToMe, isCommentsActive, canComment, onToggleComments }: TaskCardFooterProps) {
  const count = task.comments.length;
  return (
    <div className="mt-3 ml-7.5 pt-2.5 border-t border-zinc-100 flex flex-wrap items-center gap-2 text-[11.5px]">
      <div className={`${PILL} border-zinc-200/80 bg-zinc-50/80 text-zinc-600 shadow-2xs`}>
        <span className="text-[10.5px] font-medium text-zinc-400">Asignada a:</span>
        {task.assignedStaffName && task.assignedStaffId ? (
          <div className="inline-flex items-center gap-1.5 font-medium text-zinc-800">
            <Avatar name={task.assignedStaffName} seed={task.assignedStaffId} size={15} />
            <span className="truncate max-w-[130px] sm:max-w-[170px]">{task.assignedStaffName}</span>
            {isAssignedToMe && (
              <span className="rounded bg-brand-red/10 px-1 py-0.2 font-heading text-[9px] font-bold text-brand-red">Tú</span>
            )}
          </div>
        ) : (
          <span className="italic text-zinc-400">Sin asignar</span>
        )}
      </div>

      <div
        className={`${PILL} border-zinc-200/80 bg-zinc-50/80 text-zinc-600 shadow-2xs`}
        title={`Creado el ${formatDateTime(task.createdAt)} por ${task.createdByStaffName}`}
      >
        <span className="text-[10.5px] font-medium text-zinc-400">Por:</span>
        <strong className="font-semibold text-zinc-700 truncate max-w-[130px] sm:max-w-[170px]">{task.createdByStaffName}</strong>
      </div>

      <div className={`${PILL} border-zinc-200/80 bg-zinc-50/80 text-zinc-600 shadow-2xs`}>
        <span className="text-[10.5px] font-medium text-zinc-400">Creada:</span>
        <span className="font-semibold tabular-nums text-zinc-700">{formatDateTime(task.createdAt)}</span>
      </div>

      <button
        type="button"
        onClick={onToggleComments}
        className={`${PILL} font-medium transition-all cursor-pointer shadow-2xs select-none active:scale-95 ${
          isCommentsActive
            ? "border-brand-red/40 bg-red-50/80 text-brand-red font-semibold ring-1 ring-brand-red/20 shadow-xs"
            : count > 0
              ? "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900"
              : "border-zinc-200/80 bg-zinc-50/80 text-zinc-500 hover:border-zinc-300 hover:bg-white hover:text-zinc-800"
        }`}
        title={commentsToggleTitle(isCommentsActive, canComment, count)}
      >
        <MessageSquare className={`size-3.5 ${isCommentsActive ? "text-brand-red" : "text-zinc-400"}`} />
        <span>{commentsLabel(count)}</span>
        <ChevronRight className={`size-3 transition-transform ${isCommentsActive ? "text-brand-red translate-x-0.5" : "text-zinc-400"}`} />
      </button>
    </div>
  );
}
