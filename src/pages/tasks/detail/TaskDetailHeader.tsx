import { ClipboardList, FileText, History, LayoutGrid, Lock, RotateCcw, X } from "lucide-react";
import { ModuleHeader, type ModuleHeaderSection } from "../../../components/app/ModuleHeader";
import { Button } from "../../../components/ui/Button";
import { useIsMobile } from "../../../hooks/useIsMobile";
import type { TaskDetail } from "../../../types/tasks";
import { PhoneTabLabel } from "../../tickets/detail/TicketDetailHeader";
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

/** Estado, prioridad y, si se pide, el origen; en teléfonos bajan junto al asunto porque no caben en la cabecera. */
export function TaskHeaderBadges({
  task,
  className = "",
  showOrigin = false,
}: {
  task: Pick<TaskDetail, "status" | "priority" | "origin">;
  className?: string;
  showOrigin?: boolean;
}) {
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      <TaskStatusCell status={task.status} />
      {!isTaskClosed(task.status) && <PriorityCell priority={task.priority} />}
      {showOrigin && (
        <span className="inline-flex h-5 items-center rounded-md border border-zinc-200/80 bg-zinc-50 px-1.5 font-heading text-[9.5px] font-bold uppercase tracking-[0.08em] text-zinc-500">
          {task.origin === "Correo" ? "Correo" : "Manual"}
        </span>
      )}
    </div>
  );
}

/** Código, estado y pestañas de la tarea, con el historial y las acciones que permite su estado. */
export function TaskDetailHeader(props: TaskDetailHeaderProps) {
  const { task, timelineCount, onOpenTimeline, onAction } = props;
  const phone = useIsMobile(639);
  const isClosed = isTaskClosed(task.status);

  return (
    <ModuleHeader
      backTo="/tareas"
      backLabel="Volver al listado de tareas"
      title={<span className="whitespace-nowrap max-sm:text-[18px]">{task.number}</span>}
      badge={<TaskHeaderBadges task={task} className="max-sm:hidden" />}
      sections={phone ? buildPhoneSections(props) : buildSections(props)}
      stackBelowLg
      navToggle
      fillTabsBelowLg={phone}
      tabsClassName={phone ? "!h-11" : undefined}
      action={
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onOpenTimeline}
            aria-label={`Historial (${timelineCount})`}
            title="Historial de eventos"
          >
            <History className="h-[15px] w-[15px]" />
            <span className="max-lg:hidden">Historial</span>
            <span className="tabular-nums text-subtle">{timelineCount}</span>
          </Button>

          {canUpdateTask(task) && (
            <Button
              type="button"
              size="sm"
              onClick={() => onAction("update")}
              aria-label="Actualizar tarea"
              title="Actualizar tarea"
              className="group font-heading font-semibold tracking-[-0.01em] shadow-xs hover:shadow-sm transition-all active:scale-[0.98] max-sm:w-8 max-sm:px-0"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span className="max-sm:hidden">Actualizar</span>
            </Button>
          )}

          {task.canCancel && (
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => onAction("cancel")}
              aria-label="Cancelar tarea"
              title="Cancelar tarea"
              className="max-sm:w-8 max-sm:px-0"
            >
              <X className="h-3.5 w-3.5" />
              <span className="max-sm:hidden">Cancelar</span>
            </Button>
          )}

          {task.canReopen && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onAction("reopen")}
              aria-label="Reabrir tarea"
              title="Reabrir tarea"
              className="max-sm:w-8 max-sm:px-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="max-sm:hidden">Reabrir tarea</span>
            </Button>
          )}

          {!task.canComplete && !task.canCancel && !task.canReopen && isClosed && (
            <span
              title="Cierre definitivo"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50/80 px-2.5 py-1 text-[11.5px] font-semibold text-zinc-600 shadow-2xs max-sm:h-8"
            >
              <Lock className="size-3 text-zinc-400" strokeWidth={2.25} />
              <span className="max-sm:hidden">Cierre definitivo</span>
            </span>
          )}
        </div>
      }
    />
  );
}

/** Las mismas pestañas con icono y etiqueta corta para teléfono, para que quepan a la vista. */
function buildPhoneSections({ activeTab, task, canReadForms, hasForms, onSelectTab }: TaskDetailHeaderProps): ModuleHeaderSection[] {
  const sections: ModuleHeaderSection[] = [
    { label: <PhoneTabLabel icon={LayoutGrid} label="Datos" />, active: activeTab === "datos", onClick: () => onSelectTab("datos") },
    {
      label: <PhoneTabLabel icon={Lock} label="Notas" count={task.comments.length} />,
      active: activeTab === "notas",
      onClick: () => onSelectTab("notas"),
    },
  ];
  if (!canReadForms) return sections;
  sections.push({
    label: <PhoneTabLabel icon={FileText} label="Formularios" dot={Boolean(hasForms)} />,
    active: isTaskFormsTab(activeTab),
    onClick: () => onSelectTab("formularios"),
  });
  return sections;
}

function buildSections({ activeTab, task, canReadForms, hasForms, onSelectTab }: TaskDetailHeaderProps): ModuleHeaderSection[] {
  const sections: ModuleHeaderSection[] = [
    { label: "Datos", active: activeTab === "datos", onClick: () => onSelectTab("datos") },
    { label: `Notas (${task.comments.length})`, active: activeTab === "notas", onClick: () => onSelectTab("notas") },
  ];
  if (!canReadForms) return sections;
  sections.push({
    label: (
      <span className="inline-flex items-center gap-1.5">
        Formularios
        {hasForms && <span className="size-1.5 rounded-full bg-brand-red" title="Tiene formularios registrados" />}
      </span>
    ),
    active: isTaskFormsTab(activeTab),
    onClick: () => onSelectTab("formularios"),
  });
  return sections;
}
