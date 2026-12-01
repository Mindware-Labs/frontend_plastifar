export type EnterpriseFormKey = "claim" | "withdrawal" | "discrepancy" | "sheet";

/** Dashboard de un formulario: la pestaña de formularios de su ticket, con ese formulario seleccionado. */
export function enterpriseFormDashboardPath(kind: EnterpriseFormKey, id: number, ticketId: number): string {
  return `/tickets/${ticketId}?tab=formularios&form=${kind}-${id}`;
}
