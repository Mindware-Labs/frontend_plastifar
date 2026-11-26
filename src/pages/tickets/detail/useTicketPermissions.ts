import { useAuth } from "../../../context/useAuth";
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
  /** Completar o reabrir las tareas asignadas a quien mira cuando el ticket es de solo lectura para él. */
  canEditOwnTask: boolean;
  /** Comentar las tareas asignadas a quien mira cuando el ticket es de solo lectura para él. */
  canCommentOwnTask: boolean;
  /** Formularios empresariales del ciclo de vida del ticket (PF-FOR-034, 068, 291, 109). */
  canReadForms: boolean;
}

/**
 * Permisos efectivos sobre el ticket: los del rol en su departamento, anulados si el acceso es de solo lectura.
 * Quien es responsable del ticket lo trabaja con los permisos de su propio rol aunque el ticket sea de otro
 * departamento; quien solo tiene una tarea dentro lo ve en lectura y trabaja únicamente su tarea.
 * Misma regla que el backend (TicketPermissionRules y TicketTasksController.EnsureTicketTaskAction).
 */
export function useTicketPermissions(ticket: TicketDetailResponse | null): TicketPermissions {
  const { can } = usePermissions();
  const { user } = useAuth();
  const readOnly = ticket?.accessLevel === "readOnly";
  const deptId = ticket?.departmentId ?? undefined;
  const isTicketAssignee = ticket?.assignedStaffId != null && ticket.assignedStaffId === user?.staffId;
  const allowed = (permission: PermissionKey) =>
    !readOnly && (can(permission, deptId) || (isTicketAssignee && can(permission)));

  return {
    readOnly,
    canEditTicket: allowed("tickets.edit"),
    canReplyTicket: allowed("tickets.reply"),
    canUpdateStatus: allowed("tickets.close"),
    canCreateTask: allowed("tasks.create"),
    canEditTask: allowed("tasks.edit"),
    canCommentTask: allowed("tasks.comment"),
    canDeleteTask: allowed("tasks.delete"),
    canEditOwnTask: readOnly && can("tasks.edit"),
    canCommentOwnTask: readOnly && can("tasks.comment"),
    canReadForms:
      can("claims.read", deptId) || can("withdrawals.read") || can("discrepancies.read") || can("quality.read"),
  };
}
