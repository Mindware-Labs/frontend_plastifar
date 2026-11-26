import { useCallback, useEffect, useState } from "react";
import { ticketsApi } from "../../../api/tickets";
import type { TicketStaffOptionResponse } from "../../../types/api";

/**
 * Una sola carga para la pestaña de tareas y el modal de asignación; este solo repite si aquella falló.
 * Todo el personal activo se puede elegir: tickets y tareas se asignan a cualquier departamento.
 */
export function useAssignableStaff(ticketId: number | null) {
  const [assignableStaff, setAssignableStaff] = useState<TicketStaffOptionResponse[]>([]);

  useEffect(() => {
    if (!ticketId) return;
    let active = true;
    ticketsApi
      .getAssignableStaff(ticketId)
      .then((list) => {
        if (active) setAssignableStaff(list);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [ticketId]);

  /** Reintento explícito; a diferencia de la carga inicial, propaga el error a quien lo pide. */
  const reload = useCallback(async () => {
    if (!ticketId) return;
    setAssignableStaff(await ticketsApi.getAssignableStaff(ticketId));
  }, [ticketId]);

  return { assignableStaff, reloadAssignableStaff: reload };
}
