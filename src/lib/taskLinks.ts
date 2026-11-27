/** A dónde lleva una tarea: dentro de su ticket si lo tiene; si no, a su ficha. */
export function taskHref(task: { id: number; ticketId: number | null; ticketNumber: string | null }): string {
  // Sin número de ticket el id es solo el contenedor interno de formularios.
  return task.ticketId != null && task.ticketNumber
    ? `/tickets/${task.ticketId}?tab=tareas&tarea=${task.id}`
    : `/tareas/${task.id}`;
}
