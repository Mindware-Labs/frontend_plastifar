import { Button } from "../../../../components/ui/Button";
import { CopyButton } from "../../../../components/ui/CopyButton";
import { Modal } from "../../../../components/ui/Modal";
import { useModalAnimation } from "../../../../hooks/useModalAnimation";
import { formatDateTime } from "../../../../lib/format";
import type { TaskAttachment, TaskDetail } from "../../../../types/tasks";
import { TaskAttachmentInlineList } from "../../taskAttachments";
import { TaskFormDivider } from "../../TaskFormDivider";
import { ScrollFadeArea } from "../../../../components/ui/ScrollFadeArea";

interface TaskInstructionsModalProps {
  task: TaskDetail;
  attachments: TaskAttachment[];
  onOpenAttachment: (attachmentId: number) => void;
  onClose: () => void;
}

/** Texto completo de las instrucciones de apertura, cuando en la tarjeta quedan recortadas. */
export function TaskInstructionsModal({ task, attachments, onOpenAttachment, onClose }: TaskInstructionsModalProps) {
  const { isExiting, requestClose } = useModalAnimation();

  return (
    <Modal
      maxWidth="max-w-xl"
      title="Instrucciones de la tarea"
      eyebrow={`${task.number} · Apertura`}
      description={`Registrado por ${task.createdByName} el ${formatDateTime(task.createdAt)}`}
      onClose={onClose}
      isExiting={isExiting}
      onRequestClose={requestClose}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-zinc-400 select-none">
            Instrucciones registradas en la apertura
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <CopyButton
              text={task.instructions}
              label="Copiar texto completo"
              toneClassName="text-zinc-400"
              className="cursor-pointer"
            />
            <Button type="button" variant="secondary" size="sm" onClick={requestClose}>
              Cerrar
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3 text-left">
        <TaskFormDivider title="Texto de las instrucciones" />
        <ScrollFadeArea className="max-h-[50vh] rounded-lg border border-zinc-200/90 bg-zinc-50/60" contentClassName="p-3.5 text-left">
          <p className="whitespace-pre-wrap text-[12.5px] leading-relaxed text-zinc-800 selection:bg-brand-red/10 font-normal">
            {task.instructions}
          </p>
        </ScrollFadeArea>
        <TaskAttachmentInlineList attachments={attachments} onOpen={onOpenAttachment} />
      </div>
    </Modal>
  );
}
