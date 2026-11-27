import { ClipboardList } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { FormErrorNotice } from "../../components/ui/FormErrorNotice";
import { Modal } from "../../components/ui/Modal";
import { useModalAnimation } from "../../hooks/useModalAnimation";
import type { TaskDetail } from "../../types/tasks";
import { TaskCompleteForm } from "./update/TaskCompleteForm";
import { TaskProgressForm } from "./update/TaskProgressForm";
import { TaskUpdateFooter } from "./update/TaskUpdateFooter";
import { TaskUpdateModeTabs } from "./update/TaskUpdateModeTabs";
import { defaultUpdateMode, updateModeDescription, type TaskUpdateMode } from "./update/taskUpdateModel";
import { useTaskCompletion } from "./update/useTaskCompletion";
import { useTaskProgressUpdate } from "./update/useTaskProgressUpdate";

interface TaskUpdateModalProps {
  task: TaskDetail;
  onClose: () => void;
  onUpdated: (task: TaskDetail, mode: TaskUpdateMode) => void;
}

/** Registrar un avance o completar la tarea; cada pestaña conserva lo escrito al cambiar de una a otra. */
export function TaskUpdateModal({ task, onClose, onUpdated }: TaskUpdateModalProps) {
  const showProgress = task.canComment;
  const showComplete = task.canComplete;
  const [mode, setMode] = useState<TaskUpdateMode>(defaultUpdateMode(showProgress));
  const [formError, setFormError] = useState<string | null>(null);
  const { isExiting, requestClose } = useModalAnimation();

  const finish = (updateMode: TaskUpdateMode) => (saved: TaskDetail) => {
    onUpdated(saved, updateMode);
    requestClose();
  };
  const progress = useTaskProgressUpdate(task, finish("progress"), setFormError);
  const completion = useTaskCompletion(task, finish("complete"), setFormError);

  function handleKeyDown(event: React.KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      if (mode === "progress") void progress.submit();
      else void completion.submit();
    }
  }

  return (
    <Modal
      touchFields
      maxWidth="max-w-xl"
      eyebrow={task.number}
      title="Actualizar tarea"
      description={updateModeDescription(mode)}
      onClose={onClose}
      isExiting={isExiting}
      onRequestClose={requestClose}
      footer={
        <TaskUpdateFooter
          mode={mode}
          busy={progress.isSubmitting || completion.isSubmitting}
          progress={progress}
          completion={completion}
          onCancel={requestClose}
        />
      }
    >
      <div className="flex flex-col gap-3 text-left">
        <div className="rounded-lg border border-zinc-200 bg-zinc-50/60 p-3">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded bg-zinc-200/80 text-zinc-600">
              <ClipboardList className="size-3" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-[13px] font-semibold text-zinc-900 leading-tight">{task.title}</p>
              {task.instructions && (
                <p className="mt-1 text-[12px] text-zinc-600 line-clamp-2 whitespace-pre-line">{task.instructions}</p>
              )}
            </div>
          </div>
        </div>

        <TaskUpdateModeTabs mode={mode} onModeChange={setMode} showProgress={showProgress} showComplete={showComplete} />

        {formError && <FormErrorNotice message={formError} />}

        {mode === "progress" && showProgress ? (
          <TaskProgressForm progress={progress} canEdit={task.canEdit} onKeyDown={handleKeyDown} onReportError={setFormError} />
        ) : showComplete ? (
          <TaskCompleteForm completion={completion} onKeyDown={handleKeyDown} onReportError={setFormError} />
        ) : null}
      </div>
    </Modal>
  );
}
