import { useReceipts } from "../../../../context/useReceipts";
import type { TaskDetail } from "../../../../types/tasks";
import { TaskFormModal } from "../../TaskFormModal";
import { TaskReasonModal } from "../../TaskReasonModal";
import { TaskUpdateModal } from "../../TaskUpdateModal";
import type { TaskAction } from "../taskDetailModel";

interface TaskActionModalsProps {
  task: TaskDetail;
  action: TaskAction | null;
  onClose: () => void;
  onTaskSaved: (task: TaskDetail) => void;
  /** Al editar, si cambia el ticket enlazado hay que recargar el de formularios. */
  onLinkedTicketChanged: () => void;
}

/** Diálogo de la acción en curso (editar, registrar avance, cancelar o reabrir) y su aviso al guardar. */
export function TaskActionModals({ task, action, onClose, onTaskSaved, onLinkedTicketChanged }: TaskActionModalsProps) {
  const receipts = useReceipts();

  if (action === "edit") {
    return (
      <TaskFormModal
        task={task}
        onClose={onClose}
        onSaved={(saved) => {
          onClose();
          onTaskSaved(saved);
          if (saved.ticketId !== task.ticketId) onLinkedTicketChanged();
          receipts.done({ action: "editar-tarea", title: "Tarea actualizada", detail: `${saved.number} · ${saved.title}` });
        }}
      />
    );
  }

  if (action === "update") {
    return (
      <TaskUpdateModal
        task={task}
        onClose={onClose}
        onUpdated={(saved, mode) => {
          onClose();
          onTaskSaved(saved);
          if (mode === "complete") {
            receipts.done({
              action: "completar-tarea",
              title: "Tarea completada",
              detail: `${saved.number} quedó registrada como completada.`,
            });
          } else {
            receipts.done({
              action: "editar-tarea",
              title: "Avance registrado",
              detail: `${saved.number} · seguimiento guardado en el historial.`,
            });
          }
        }}
      />
    );
  }

  if (action === "cancel" || action === "reopen") {
    const isReopen = action === "reopen";
    return (
      <TaskReasonModal
        task={task}
        mode={action}
        onClose={onClose}
        onSaved={(saved) => {
          onClose();
          onTaskSaved(saved);
          receipts.done({
            action: isReopen ? "reabrir-tarea" : "cancelar-tarea",
            title: isReopen ? "Tarea reabierta" : "Tarea cancelada",
            detail: `${saved.number} actualizada correctamente.`,
          });
        }}
      />
    );
  }

  return null;
}
