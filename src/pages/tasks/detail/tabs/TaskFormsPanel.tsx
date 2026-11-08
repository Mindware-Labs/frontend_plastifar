import { Alert } from "../../../../components/ui/Alert";
import { Button } from "../../../../components/ui/Button";
import { TicketFormsSkeleton } from "../../../../components/ui/Skeleton";
import type { TicketDetailResponse } from "../../../../types/api";
import type { TaskDetail } from "../../../../types/tasks";
import { TaskFormsTab, type RegisteredFormItem } from "../../TaskFormsTab";

interface TaskFormsPanelProps {
  task: TaskDetail;
  /** Se oculta en vez de desmontarse fuera de su pestaña. */
  visible: boolean;
  formTicket: TicketDetailResponse | null;
  error: string | null;
  onRetry: () => void;
  onHasFormsChanged: (hasForms: boolean) => void;
  onFormsChanged: () => void;
  onViewDocument: (form: RegisteredFormItem) => void;
}

/** Formularios PF-FOR de la tarea sobre su ticket interno; mientras llega el ticket muestra el esqueleto. */
export function TaskFormsPanel({
  task,
  visible,
  formTicket,
  error,
  onRetry,
  onHasFormsChanged,
  onFormsChanged,
  onViewDocument,
}: TaskFormsPanelProps) {
  return (
    <div className={visible ? "block space-y-3.5" : "hidden"}>
      {error ? (
        <div className="space-y-3">
          <Alert variant="error">{error}</Alert>
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            Reintentar
          </Button>
        </div>
      ) : formTicket ? (
        <TaskFormsTab
          task={task}
          formHostTicket={formTicket}
          onHasFormsChanged={onHasFormsChanged}
          onFormsChanged={onFormsChanged}
          onViewDocument={onViewDocument}
        />
      ) : (
        <TicketFormsSkeleton />
      )}
    </div>
  );
}
