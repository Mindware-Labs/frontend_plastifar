import type { StatusTag } from "../../../components/app/StatusTagSummary";

/** Catálogos de tickets que se activan y desactivan, como motivos y veredictos. */
export type CatalogStatusFilter = "todos" | "activos" | "inactivos";
export type CatalogBulkAction = "activate" | "deactivate" | "delete";

/** Etiquetas de la cabecera: total, activos e inactivos, con el sustantivo del catálogo. */
export function catalogStatusTags(
  counts: { all: number; active: number; inactive: number },
  singular: string,
  plural: string,
): StatusTag<CatalogStatusFilter>[] {
  return [
    {
      key: "todos",
      label: counts.all === 1 ? singular : plural,
      count: counts.all,
      tone: "neutral",
      title: `Mostrar todos los ${plural}`,
    },
    {
      key: "activos",
      label: counts.active === 1 ? "activo" : "activos",
      count: counts.active,
      tone: "emerald",
      dot: true,
      title: `Filtrar por ${plural} activos`,
    },
    {
      key: "inactivos",
      label: counts.inactive === 1 ? "inactivo" : "inactivos",
      count: counts.inactive,
      tone: "red",
      dot: true,
      title: `Filtrar por ${plural} inactivos`,
    },
  ];
}

/** Aviso cuando un borrado en lote omite elementos que algún ticket usa. */
export function bulkDeleteShortfall(
  action: CatalogBulkAction,
  result: { updatedCount: number; totalRequested: number },
): string | null {
  if (action !== "delete" || result.updatedCount >= result.totalRequested) return null;
  return `Se eliminaron ${result.updatedCount} de ${result.totalRequested}. Los demás están en uso en tickets; desactívalos en su lugar.`;
}
