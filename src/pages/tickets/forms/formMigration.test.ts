import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildMigratedEditor, buildMigrationSource, defaultMigrationTarget, extractCommonData } from "./formMigration.ts";
import type { RegisteredFormItem } from "./formTypes.ts";

const base = { key: "k", code: "PF-FOR-034", title: "Reclamación de Clientes", badgeText: "Abierta" };
const context = { clientId: 12, ticketId: 40, subject: "Lote defectuoso" };

const claimForm = {
  ...base,
  type: "reclamacion",
  data: {
    invoiceRef: "F-100",
    description: "",
    reason: "Avería",
    lines: [
      { productId: 7, defectiveQuantity: 0, invoicedQuantity: 5, unitPrice: 12.5, productName: "Saco" },
      { productId: 8, defectiveQuantity: null, invoicedQuantity: null, unitPrice: null, productName: "Tapa" },
    ],
  },
} as unknown as RegisteredFormItem;

describe("extractCommonData", () => {
  it("de una reclamación toma la factura, el motivo si no hay descripción y la cantidad disponible", () => {
    assert.deepEqual(extractCommonData(claimForm), {
      invoiceRef: "F-100",
      description: "Avería",
      lines: [
        { productId: "7", quantity: "5", unitPrice: "12.5", productName: "Saco" },
        { productId: "8", quantity: "1", unitPrice: "", productName: "Tapa" },
      ],
    });
  });

  it("de una discrepancia usa la factura de la primera línea y el faltante", () => {
    const form = {
      ...base,
      type: "discrepancia",
      data: { discrepancy: { note: "Faltó un pallet", lines: [{ productId: 3, invoiceRef: "F-9", shortageQuantity: 4, surplusQuantity: 0, productName: "Film" }] } },
    } as unknown as RegisteredFormItem;
    const data = extractCommonData(form);
    assert.equal(data.invoiceRef, "F-9");
    assert.equal(data.lines[0].quantity, "4");
  });

  it("de una HCA sin producto no lleva líneas", () => {
    const form = { ...base, type: "hca", data: { description: null, productId: null } } as unknown as RegisteredFormItem;
    assert.deepEqual(extractCommonData(form), { invoiceRef: "", description: "", lines: [] });
  });
});

describe("buildMigrationSource", () => {
  it("rotula con código y título", () => {
    assert.equal(buildMigrationSource(claimForm).label, "PF-FOR-034 · Reclamación de Clientes");
  });
});

describe("defaultMigrationTarget", () => {
  it("propone el primer formato distinto del de origen", () => {
    assert.equal(defaultMigrationTarget("reclamacion"), "retiro");
    assert.equal(defaultMigrationTarget("retiro"), "reclamacion");
  });
});

describe("buildMigratedEditor", () => {
  const source = extractCommonData(claimForm);

  it("a retiro pasa cada línea en unidades sin empaque", () => {
    const editor = buildMigratedEditor("retiro", source, true, context);
    assert.equal(editor.type, "retiro");
    if (editor.type !== "retiro") return;
    assert.deepEqual(editor.initialLines?.[0], {
      productId: "7",
      quantity: "5",
      quantityUnit: "UND",
      packDetail: "",
      unitPrice: "12.5",
    });
  });

  it("a discrepancia pone factura genérica si falta y el cliente del ticket", () => {
    const editor = buildMigratedEditor("discrepancia", { ...source, invoiceRef: "" }, true, context);
    if (editor.type !== "discrepancia") return assert.fail("tipo inesperado");
    assert.equal(editor.initialData?.lines?.[0].invoiceRef, "FAC-001");
    assert.equal(editor.initialData?.lines?.[0].clientId, "12");
    assert.equal(editor.initialData?.note, "Avería");
  });

  it("sin migrar datos comunes la reclamación arranca vacía pero con estructura", () => {
    const editor = buildMigratedEditor("reclamacion", source, false, context);
    assert.deepEqual(editor, { type: "reclamacion", initialData: { invoiceRef: "", description: "", lines: [] } });
  });

  it("a HCA cae al asunto del ticket si no hay descripción", () => {
    const editor = buildMigratedEditor("hca", source, false, context);
    assert.deepEqual(editor, { type: "hca", defaults: { clientId: 12, ticketId: 40, description: "Lote defectuoso" } });
  });
});
