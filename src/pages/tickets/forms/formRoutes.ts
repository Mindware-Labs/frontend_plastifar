import type { EnterpriseFormPickerKey } from "../../../lib/enterpriseFormDrafts";
import type { RegisteredFormItem } from "./formTypes";

/** Ruta del documento oficial imprimible de un formulario registrado. */
export function formPrintPath(form: RegisteredFormItem): string {
  switch (form.type) {
    case "reclamacion":
      return `/reclamaciones/${form.data.id}/imprimir`;
    case "retiro":
      return `/retiros/${form.data.id}/imprimir`;
    case "discrepancia":
      return `/discrepancias/${form.data.discrepancy.id}/imprimir`;
    case "hca":
      return `/calidad/hca/${form.data.id}/imprimir`;
  }
}

/** Ficha completa en su módulo; reclamaciones y HCA se abren en el editor del ticket, no en otra página. */
export function formDetailPath(form: RegisteredFormItem): string | null {
  if (form.type === "retiro") return `/retiros/${form.data.id}`;
  if (form.type === "discrepancia") return `/discrepancias/${form.data.discrepancy.id}`;
  return null;
}

/** Interpreta `?openForm=` (clave del selector o un alias en minúsculas) como formulario nuevo que abrir. */
export function pickerKeyFromOpenFormParam(value: string): EnterpriseFormPickerKey | null {
  const lower = value.toLowerCase();
  if (lower === "reclamacion") return "Reclamacion";
  if (lower.includes("retiro")) return "RetiroMercancia";
  if (lower.includes("discrepancia")) return "DiscrepanciaCarga";
  if (lower === "hca") return "Hca";
  return null;
}
