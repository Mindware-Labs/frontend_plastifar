import { ClipboardList, History, Lock, RotateCcw, X } from "lucide-react";
import { ModuleHeader, type ModuleHeaderSection } from "../../../components/app/ModuleHeader";
import { Button } from "../../../components/ui/Button";
import type { TaskDetail } from "../../../types/tasks";
import { PriorityCell } from "../../tickets/ticketCells";
import { TaskStatusCell } from "../taskCells";
import type { TaskDetailTab } from "../TaskTimelineSheet";
import { canUpdateTask, isTaskClosed, isTaskFormsTab, type TaskAction } from "./taskDetailModel";

interface TaskDetailHeaderProps {
  task: TaskDetail;
  timelineCount: number;
  activeTab: TaskDetailTab;
  onSelectTab: (tab: TaskDetailTab) => void;
  canReadForms: boolean;
  /** Punto rojo en «Formularios» cuando la tarea ya tiene alguno registrado. */
  hasForms: boolean | null;
  onOpenTimeline: () => void;
  onAction: (action: TaskAction) => void;
}

/** Código, estado y pestañas de la tarea, con el historial y las acciones que permite su estado. */
export function TaskDetailHeader({
  task,
  timelineCount,
  activeTab,
  onSelectTab,
  canReadForms,
  hasForms,
  onOpenTimeline,
  onAction,
}: TaskDetailHeaderProps) {
  const isClosed = isTaskClosed(task.status);

  const sections: ModuleHeaderSection[] = [
    { label: "Datos", active: activeTab === "datos", onClick: () => onSelectTab("datos") },
    { label: `Notas (${task.comments.length})`, active: activeTab === "notas", onClick: () => onSelectTab("notas") },
    ...(canReadForms
      ? [
          {
            label: (
              <span className="inline-flex items-center gap-1.5">
                Formularios
                {hasForms && (
                  <span className="size-1.5 rounded-full bg-brand-red" title="Tiene formularios registrados" />
                )}
              </span>
            ),
            active: isTaskFormsTab(activeTab),
            onClick: () => onSelectTab("formularios"),
          },
        ]
      : []),
  ];

  return (
    <ModuleHeader
      backTo="/tareas"
      backLabel="Volver al listado de tareas"
      title={task.number}
      badge={
        <div className="flex items-center gap-1.5">
          <TaskStatusCell status={task.status} />
          {!isClosed && <PriorityCell priority={task.priority} />}
        </div>
      }
      sections={sections}
      action={
        <div className="flex items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onOpenTimeline}>
            <History className="h-[15px] w-[15px]" />
            Historial
            <span className="tabular-nums text-subtle">{timelineCount}</span>
          </Button>

          {canUpdateTask(task) && (
            <Button
              type="button"
              size="sm"
              onClick={() => onAction("update")}
              className="group font-heading font-semibold tracking-[-0.01em] shadow-xs hover:shadow-sm transition-all active:scale-[0.98]"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Actualizar
            </Button>
          )}

          {task.canCancel && (
            <Button type="button" variant="danger" size="sm" onClick={() => onAction("cancel")}>
              <X className="h-3.5 w-3.5" />
              Cancelar
            </Button>
          )}

          {task.canReopen && (
            <Button type="button" variant="secondary" size="sm" onClick={() => onAction("reopen")}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reabrir tarea
            </Button>
          )}

          {!task.canComplete && !task.canCancel && !task.canReopen && isClosed && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50/80 px-2.5 py-1 text-[11.5px] font-semibold text-zinc-600 shadow-2xs">
              <Lock className="size-3 text-zinc-400" strokeWidth={2.25} />
              <span>Cierre definitivo</span>
            </span>
          )}
        </div>
      }
    />
  );
}
