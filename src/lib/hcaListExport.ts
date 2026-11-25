import type { CorrectiveActionSheet } from "../types/quality";
import { formatDay } from "./dates";
import { datedFilenameStem } from "./exportFilename";
import { normalizeHcaStatus } from "./quality";
import {
  exportPlastifarListToExcel,
  exportPlastifarListToPdf,
  type PlastifarListReportOptions,
} from "./plastifarListReport";

const HCA_LIST_REPORT_TITLE = "REPORTE HECHO, CAUSA Y ACCIÓN (HCA)";

const HCA_LIST_HEADERS = [
  "Código HCA",
  "Cliente",
  "Línea de Producto",
  "Planta",
  "Responsable",
  "Fecha Detección",
  "Estado",
] as const;

const HCA_LIST_COL_WEIGHTS = [26, 42, 30, 24, 34, 26, 26];

function hcaListRowValues(sheet: CorrectiveActionSheet): string[] {
  return [
    sheet.number,
    sheet.clientName,
    sheet.productLineName,
    sheet.plantName || "—",
    sheet.responsibleName,
    sheet.detectedAt ? formatDay(sheet.detectedAt.slice(0, 10)) : "",
    normalizeHcaStatus(sheet.status),
  ];
}

// Función y no constante: la fecha del nombre se toma al exportar.
function hcaListReportOptions(): PlastifarListReportOptions<CorrectiveActionSheet> {
  return {
    reportTitle: HCA_LIST_REPORT_TITLE,
    formCode: "PF-FOR-109",
    formRevision: "00",
    filenameStem: datedFilenameStem("HCA_Acciones_Correctivas"),
    worksheetName: "HCA",
    listBandTitle: "I. LISTADO DE HCA (PF-FOR-109)",
    headers: HCA_LIST_HEADERS,
    colWeights: HCA_LIST_COL_WEIGHTS,
    getRowValues: hcaListRowValues,
  };
}

export async function exportHcasListToExcel(items: CorrectiveActionSheet[]): Promise<void> {
  await exportPlastifarListToExcel(items, hcaListReportOptions());
}

export async function exportHcasListToPdf(items: CorrectiveActionSheet[]): Promise<void> {
  await exportPlastifarListToPdf(items, hcaListReportOptions());
}
