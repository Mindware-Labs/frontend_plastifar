import { Lock, Plus } from "lucide-react";
import { tasksApi } from "../../../../api/tasks";
import { InternalNoteThread } from "../../../../components/notes/InternalNoteThread";
import { Button } from "../../../../components/ui/Button";
import { useReceipts } from "../../../../context/useReceipts";
import type { TaskAttachment, TaskDetail } from "../../../../types/tasks";
import { TaskAttachmentInlineList } from "../../taskAttachments";
import { isTaskClosed, taskNotesEmptyCopy, toTaskNoteThreadItems } from "../taskDetailModel";

interface TaskNotesTabProps {
  task: TaskDetail;
  currentStaffId: number | undefined;
  /** Adjuntos de seguimiento agrupados por la nota a la que acompañan. */
  noteAttachments: Map<number, TaskAttachment[]>;
  onAddNote: () => void;
  onOpenAttachment: (attachmentId: number) => void;
  reloadTask: () => Promise<void>;
}

/** Notas internas de la tarea en hilo, con respuestas y el acceso para añadir una nueva. */
export function TaskNotesTab({
  task,
  currentStaffId,
  noteAttachments,
  onAddNote,
  onOpenAttachment,
  reloadTask,
}: TaskNotesTabProps) {
  const receipts = useReceipts();
  const isClosed = isTaskClosed(task.status);
  const canAddNote = !isClosed && task.canComment;

  const replyToNote = async (parentId: number, body: string) => {
    await tasksApi.comment(task.id, body, parentId);
    await reloadTask();
    receipts.done({ action: "nota-tarea-respuesta", title: "Respuesta guardada", detail: task.number });
  };

  if (task.comments.length === 0) {
    const empty = taskNotesEmptyCopy(task.status);
    return (
      <div className="space-y-3.5">
        <div className="rounded-lg border border-dashed border-amber-200/80 bg-amber-50/20 px-6 py-8 text-center">
          <div className="mx-auto flex size-9 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <Lock className="size-4" strokeWidth={2.25} />
          </div>
          <p className="mt-2.5 font-heading text-[14px] font-semibold text-zinc-800">{empty.title}</p>
          <p className="mx-auto mt-1 max-w-sm text-[12px] leading-relaxed text-zinc-500">{empty.body}</p>
          {canAddNote && (
            <Button type="button" size="sm" onClick={onAddNote} className="mt-4">
              <Plus className="h-[14px] w-[14px]" />
              Añadir nota
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5 font-heading text-[10px] font-bold uppercase tracking-[0.08em] tabular-nums text-zinc-400">
          <Lock className="h-3 w-3 text-amber-600" />
          <span>
            {task.comments.length} {task.comments.length === 1 ? "nota interna" : "notas internas"}
          </span>
        </div>
        <span aria-hidden className="h-px flex-1 bg-zinc-200/70" />
        {canAddNote && (
          <Button type="button" size="sm" onClick={onAddNote}>
            <Plus className="h-[14px] w-[14px]" />
            Añadir nota
          </Button>
        )}
      </div>

      <InternalNoteThread
        notes={toTaskNoteThreadItems(task.comments)}
        currentStaffId={currentStaffId}
        canReply={canAddNote}
        onReply={replyToNote}
        renderExtra={(note) => (
          <TaskAttachmentInlineList
            attachments={noteAttachments.get(note.id) ?? []}
            onOpen={onOpenAttachment}
            compact
          />
        )}
      />
    </div>
  );
}
