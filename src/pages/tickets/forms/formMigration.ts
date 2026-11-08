import type { EnterpriseFormType, FormEditorState, NewFormContext, RegisteredFormItem } from "./formTypes";

/** Datos que comparten los cuatro formularios y se pueden llevar de uno a otro. */
export interface CommonExtractedData {
  invoiceRef: string;
  description: string;
  lines: Array<{ productId: string; quantity: string; unitPrice: string; productName?: string }>;
}

export interface MigrationSource {
  type: EnterpriseFormType;
  label: string;
  data: CommonExtractedData;
}

export const MIGRATION_TARGETS: ReadonlyArray<{ id: EnterpriseFormType; code: string; label: string; desc: string }> = [
  { id: "reclamacion", code: "PF-FOR-034", label: "Reclamación de Clientes", desc: "Quejas, averías y diferencias" },
  { id: "retiro", code: "PF-FOR-068", label: "Solicitud de Retiro", desc: "Recogida de mercancía física" },
  { id: "discrepancia", code: "PF-FOR-291", label: "Discrepancia de Cargas", desc: "Sobrantes/faltantes en despacho" },
  { id: "hca", code: "PF-FOR-109", label: "Hecho, Causa y Acción", desc: "Calidad y causa raíz interna" },
];

const EMPTY_DATA: CommonExtractedData = { invoiceRef: "", description: "", lines: [] };

const priceText = (value: number | null) => (value !== null ? String(value) : "");

export function extractCommonData(form: RegisteredFormItem): CommonExtractedData {
  switch (form.type) {
    case "reclamacion": {
      const c = form.data;
      return {
        invoiceRef: c.invoiceRef ?? "",
        description: c.description || c.reason || "",
        lines: (c.lines || []).map((l) => ({
          productId: String(l.productId),
          quantity: String(l.defectiveQuantity || l.invoicedQuantity || 1),
          unitPrice: priceText(l.unitPrice),
          productName: l.productName,
        })),
      };
    }
    case "retiro": {
      const w = form.data;
      return {
        invoiceRef: "",
        description: `Retiro de mercancía: ${w.reason}`,
        lines: (w.lines || []).map((l) => ({
          productId: String(l.productId),
          quantity: String(l.quantity),
          unitPrice: priceText(l.unitPrice),
          productName: l.productName,
        })),
      };
    }
    case "discrepancia": {
      const d = form.data.discrepancy;
      return {
        invoiceRef: d.lines[0]?.invoiceRef ?? "",
        description: d.note ?? "",
        lines: (d.lines || []).map((l) => ({
          productId: String(l.productId),
          quantity: String(l.shortageQuantity || l.surplusQuantity || 1),
          unitPrice: "",
          productName: l.productName,
        })),
      };
    }
    case "hca": {
      const s = form.data;
      return {
        invoiceRef: "",
        description: s.description ?? "",
        lines: s.productId
          ? [{ productId: String(s.productId), quantity: "1", unitPrice: "", productName: s.productName ?? undefined }]
          : [],
      };
    }
  }
}

export function buildMigrationSource(form: RegisteredFormItem): MigrationSource {
  return { type: form.type, label: `${form.code} · ${form.title}`, data: extractCommonData(form) };
}

/** Destino inicial: el primer formulario distinto del de origen. */
export function defaultMigrationTarget(source: EnterpriseFormType): EnterpriseFormType {
  return MIGRATION_TARGETS.find((t) => t.id !== source)?.id ?? "retiro";
}

/** Formulario nuevo de destino, prellenado con los datos comunes si se pidió migrarlos. */
export function buildMigratedEditor(
  target: EnterpriseFormType,
  source: CommonExtractedData,
  migrateCommonFields: boolean,
  context: NewFormContext,
): FormEditorState {
  const data = migrateCommonFields ? source : EMPTY_DATA;
  switch (target) {
    case "reclamacion":
      return {
        type: target,
        initialData: {
          invoiceRef: data.invoiceRef,
          description: data.description,
          lines: data.lines.map((l) => ({
            productId: l.productId,
            defectiveQuantity: l.quantity,
            invoicedQuantity: l.quantity,
            unitPrice: l.unitPrice,
          })),
        },
      };
    case "retiro":
      return {
        type: target,
        initialLines: data.lines.map((l) => ({
          productId: l.productId,
          quantity: l.quantity || "1",
          quantityUnit: "UND",
          packDetail: "",
          unitPrice: l.unitPrice,
        })),
      };
    case "discrepancia":
      return {
        type: target,
        initialData: {
          note: data.description,
          lines: data.lines.map((l) => ({
            productId: l.productId,
            invoiceRef: data.invoiceRef || "FAC-001",
            clientId: context.clientId ? String(context.clientId) : "",
            surplusQuantity: "",
            shortageQuantity: l.quantity || "1",
          })),
        },
      };
    case "hca":
      return {
        type: target,
        defaults: {
          clientId: context.clientId ?? 0,
          ticketId: context.ticketId,
          description: data.description || context.subject,
        },
      };
  }
}
