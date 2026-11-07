import { usePermissions } from "../../../hooks/usePermissions";
import type { PermissionKey } from "../../../lib/permissions";
import type { TicketDetailResponse } from "../../../types/api";

export interface TicketPermissions {
  readOnly: boolean;
  canEditTicket: boolean;
  canReplyTicket: boolean;
  canUpdateStatus: boolean;
  canCreateTask: boolean;
  canEditTask: boolean;
  canCommentTask: boolean;
  canDeleteTask: boolean;
  /** Formularios empresariales del ciclo de vida del ticket (PF-FOR-034, 068, 291, 109). */
  canReadForms: boolean;
}

/** Permisos efectivos sobre el ticket: los del rol en su departamento, anulados si el acceso es de solo lectura. */
export function useTicketPermissions(ticket: TicketDetailResponse | null): TicketPermissions {
  const { can } = usePermissions();
  const readOnly = ticket?.accessLevel === "readOnly";
  const deptId = ticket?.departmentId ?? undefined;
  const allowed = (permission: PermissionKey) => !readOnly && can(permission, deptId);

  return {
    readOnly,
    canEditTicket: allowed("tickets.edit"),
    canReplyTicket: allowed("tickets.reply"),
    canUpdateStatus: allowed("tickets.close"),
    canCreateTask: allowed("tasks.create"),
    canEditTask: allowed("tasks.edit"),
    canCommentTask: allowed("tasks.comment"),
    canDeleteTask: allowed("tasks.delete"),
    canReadForms:
      can("claims.read", deptId) || can("withdrawals.read") || can("discrepancies.read") || can("quality.read"),
  };
}
