import { tasksApi } from "../../../api/tasks";
import type { BulkModalMode, BulkTaskValues } from "./bulkTaskModel";

/** Llama al endpoint de la acción con su dato; devuelve cuántas tareas cambiaron. */
export async function runBulkTaskAction(mode: BulkModalMode, taskIds: number[], values: BulkTaskValues): Promise<number> {
  switch (mode) {
    case "asignar":
      return (await tasksApi.bulkAssign({ taskIds, staffId: values.staffId ? Number(values.staffId) : null })).updatedCount;
    case "prioridad":
      return (await tasksApi.bulkPriority({ taskIds, priority: values.priority })).updatedCount;
    case "estado":
      return (await tasksApi.bulkStatus({ taskIds, status: values.status })).updatedCount;
    case "completar":
      return (await tasksApi.bulkComplete({ taskIds, comment: values.comment.trim() || undefined })).updatedCount;
    case "cancelar":
      return (await tasksApi.bulkCancel({ taskIds, reason: values.reason.trim() })).updatedCount;
  }
}
