import { useCallback, useEffect, useMemo, useState } from "react";
import { ticketsApi } from "../../../api/tickets";
import { markStaffOutsideDepartment } from "../../../lib/staffOptions";
import type { TicketStaffOptionResponse } from "../../../types/api";

/** Una sola carga para la pestaña de tareas y el modal de asignación; este solo repite si aquella falló. */
export function useAssignableStaff(ticketId: number | null, department: { id: number | null | undefined; name?: string | null }) {
  const [allStaff, setAllStaff] = useState<TicketStaffOptionResponse[]>([]);

  useEffect(() => {
    if (!ticketId) return;
    let active = true;
    ticketsApi
      .getAssignableStaff(ticketId)
      .then((list) => {
        if (active) setAllStaff(list);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [ticketId]);

  /** Reintento explícito; a diferencia de la carga inicial, propaga el error a quien lo pide. */
  const reload = useCallback(async () => {
    if (!ticketId) return;
    setAllStaff(await ticketsApi.getAssignableStaff(ticketId));
  }, [ticketId]);

  const { id: departmentId, name: departmentName } = department;
  /** Todo el personal activo; quien no pertenece al departamento del ticket queda marcado y bloqueado. */
  const assignableStaff = useMemo(
    () => markStaffOutsideDepartment(allStaff, { id: departmentId, name: departmentName }),
    [allStaff, departmentId, departmentName],
  );

  return { assignableStaff, reloadAssignableStaff: reload };
}
