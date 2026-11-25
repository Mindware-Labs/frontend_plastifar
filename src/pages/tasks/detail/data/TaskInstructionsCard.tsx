import { FileText } from "lucide-react";
import { AlignedClampBody } from "../../../../components/ui/AlignedClampBody";
import { formatDateTime } from "../../../../lib/format";
import type { TaskAttachment, TaskDetail } from "../../../../types/tasks";
import { TaskAttachmentInlineList } from "../../taskAttachments";
import { TASK_ACTIVITY_CARD_ID } from "./TaskActivityCard";
import { TaskCard } from "./taskDataParts";

interface TaskInstructionsCardProps {
  task: TaskDetail;
  initialAttachments: TaskAttachment[];
  evidenceAttachments: TaskAttachment[];
  onOpenAttachment: (attachmentId: number) => void;
  onExpand: () => void;
}

/** Instrucciones de apertura con sus adjuntos y, si la tarea se cerró, el cierre o la cancelación. */
export function TaskInstructionsCard({
  task,
  initialAttachments,
  evidenceAttachments,
  onOpenAttachment,
  onExpand,
}: TaskInstructionsCardProps) {
  return (
    <TaskCard
      icon={FileText}
      title="Instrucciones de la Tarea"
      aside={<span className="text-[11px] text-zinc-400 font-mono tabular-nums max-sm:hidden">{formatDateTime(task.createdAt)}</span>}
    >
      <AlignedClampBody
        alignToId={TASK_ACTIVITY_CARD_ID}
        onExpand={onExpand}
        label="Haz clic para ver las instrucciones completas"
      >
        <div className="space-y-3">
          <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-zinc-800">{task.instructions}</p>

          {task.completionComment && (
            <div className="rounded-md border border-emerald-200/80 bg-emerald-50/70 p-3 mt-3">
              <p className="font-heading text-[10.5px] font-semibold uppercase tracking-[0.06em] text-emerald-700">
                Cierre · {task.completedByName ?? "Completado"} · {task.completedAt ? formatDateTime(task.completedAt) : ""}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-emerald-950">
                {task.completionComment}
              </p>
              <TaskAttachmentInlineList attachments={evidenceAttachments} onOpen={onOpenAttachment} compact />
            </div>
          )}

          <TaskAttachmentInlineList attachments={initialAttachments} onOpen={onOpenAttachment} />

          {task.cancelReason && (
            <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3 mt-3">
              <p className="font-heading text-[10.5px] font-semibold uppercase tracking-[0.06em] text-zinc-500">
                Cancelación · {task.cancelledByName ?? "Cancelado"} · {task.cancelledAt ? formatDateTime(task.cancelledAt) : ""}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-zinc-700">{task.cancelReason}</p>
            </div>
          )}
        </div>
      </AlignedClampBody>
    </TaskCard>
  );
}
