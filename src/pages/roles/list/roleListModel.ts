export type FilterKey = "todos" | "activos" | "sistema" | "personalizados";

export type BulkAction = "activate" | "deactivate" | "delete";

const BULK_TITLES: Record<BulkAction, string> = {
  activate: "Roles activados",
  deactivate: "Roles desactivados",
  delete: "Roles eliminados",
};

/** Resultado de una acción en lote: aviso de omitidos o recibo de éxito. */
export function bulkOutcome(
  action: BulkAction,
  result: { updatedCount: number; totalRequested: number },
): { kind: "partial"; message: string } | { kind: "done"; title: string; detail: string } {
  if (result.updatedCount < result.totalRequested) {
    const skipped = result.totalRequested - result.updatedCount;
    return {
      kind: "partial",
      message:
        action === "delete"
          ? `Se eliminaron ${result.updatedCount} de ${result.totalRequested}. ${skipped} omitidos (sistema, en uso o predeterminados en departamentos).`
          : `Se actualizaron ${result.updatedCount} de ${result.totalRequested}. Los roles del sistema se omiten.`,
    };
  }
  return {
    kind: "done",
    title: BULK_TITLES[action],
    detail: `${result.updatedCount} ${result.updatedCount === 1 ? "rol" : "roles"}`,
  };
}

/** Texto del recuento de permisos de un rol personalizado. */
export function permissionCountLabel(count: number) {
  return `${count} ${count === 1 ? "permiso" : "permisos"}`;
}
