import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { CustomerClaim } from "../../../types/claims";
import {
  buildClaimDefaultValues,
  buildClaimRequest,
  buildTreatmentRequest,
  claimTopicOptions,
  hasAnyPrice,
  inferQualityIntent,
  pickPhone,
  reasonOtherError,
} from "./claimFormValues.ts";
import { plantTileOptions, qualityIntentOptions } from "./claimOptions.ts";
import { claimFormSchema, emptyClaimLine } from "./claimSchema.ts";
import { claimFieldLocation } from "./claimSteps.ts";

const newValues = () =>
  buildClaimDefaultValues({ claim: undefined, initialData: undefined, ticketTopicId: 3, contact: {} });

describe("buildClaimDefaultValues", () => {
  it("en alta sugiere motivo, contacto y teléfono desde el ticket", () => {
    const values = buildClaimDefaultValues({
      claim: undefined,
      initialData: { invoiceRef: "F-1", lines: [{ productId: "9", defectiveQuantity: "2" }] },
      ticketTopicId: 3,
      contact: { name: null, clientContactPersonName: "Ana", phone: " ", clientPhone: "8095551234" },
    });
    assert.deepEqual(
      [values.topicId, values.contactName, values.invoiceRef, values.currency, values.lines[0].defectiveQuantity],
      ["3", "Ana", "F-1", "DOP", "2"],
    );
    assert.notEqual(values.contactPhone, "");
  });

  it("sin datos previos arranca con una línea vacía", () => {
    assert.deepEqual(newValues().lines, [emptyClaimLine()]);
  });
});

describe("inferQualityIntent", () => {
  it("recuerda si Calidad se descartó o ya tiene algo", () => {
    assert.equal(inferQualityIntent(undefined), "");
    assert.equal(inferQualityIntent({ qualitySectionWaived: true } as CustomerClaim), "waive");
    assert.equal(
      inferQualityIntent({ qualitySectionWaived: false, requiresCorrectiveAction: false, customerSatisfied: null } as CustomerClaim),
      "fill",
    );
  });
});

describe("pickPhone", () => {
  it("toma el primero con contenido", () => {
    assert.equal(pickPhone(null, "  ", " 809 ", "829"), "809");
    assert.equal(pickPhone(undefined), "");
  });
});

describe("claimTopicOptions", () => {
  const topics = [
    { id: 1, name: "Avería", isActive: true },
    { id: 2, name: "Viejo", isActive: false },
  ] as never;

  it("lista los activos y conserva el guardado aunque esté inactivo", () => {
    assert.deepEqual(claimTopicOptions(topics, null).map((o) => o.value), ["1"]);
    assert.deepEqual(claimTopicOptions(topics, { id: 2, reason: "Viejo" }).map((o) => o.label), ["Viejo", "Avería"]);
  });
});

describe("reglas del formulario", () => {
  it("con «Otros» exige al menos 3 caracteres de detalle", () => {
    assert.match(reasonOtherError("Otros", "ab") ?? "", /Especifica el motivo/);
    assert.equal(reasonOtherError("Otros", "Tapa rota"), null);
    assert.equal(reasonOtherError("Avería", ""), null);
  });

  it("detecta si alguna línea lleva precio", () => {
    assert.equal(hasAnyPrice([{ unitPrice: " " }, { unitPrice: "" }]), false);
    assert.equal(hasAnyPrice([{ unitPrice: "12.5" }]), true);
    assert.equal(hasAnyPrice(undefined), false);
  });

  it("el esquema exige moneda si alguna línea lleva precio", () => {
    const base = { ...newValues(), topicId: "1", affectedAreas: ["Calidad"], plantIds: ["1"], description: "x".repeat(25) };
    const line = { ...emptyClaimLine(), productId: "5", unitPrice: "10" };
    const result = claimFormSchema.safeParse({ ...base, currency: "", lines: [line] });
    assert.deepEqual(result.error?.issues.map((i) => i.path.join(".")), ["currency"]);
  });

  it("limita decimales: 2 en cantidades y 4 en el precio", () => {
    const base = { ...newValues(), topicId: "1", affectedAreas: ["Calidad"], plantIds: ["1"], description: "x".repeat(25) };
    const bad = claimFormSchema.safeParse({ ...base, lines: [{ ...emptyClaimLine(), productId: "1", unitsPurchased: "1.234" }] });
    assert.equal(bad.success, false);
    const ok = claimFormSchema.safeParse({ ...base, lines: [{ ...emptyClaimLine(), productId: "1", unitPrice: "1.2345" }] });
    assert.equal(ok.success, true);
  });
});

describe("buildClaimRequest y buildTreatmentRequest", () => {
  it("manda null en lo vacío, el detalle solo con «Otros» y la moneda si hay precio", () => {
    const values = {
      ...newValues(),
      topicId: "4",
      reasonOther: "  detalle  ",
      currency: "",
      lines: [{ ...emptyClaimLine(), productId: "7", unitPrice: "3" }],
    };
    const request = buildClaimRequest(values, "Otros");
    assert.deepEqual([request.topicId, request.reasonOther, request.country, request.currency], [4, "detalle", null, ""]);
    assert.equal(request.lines[0].unitPrice, 3);
    assert.equal(buildClaimRequest({ ...values, lines: [{ ...emptyClaimLine(), productId: "7" }] }, "Avería").currency, null);
    assert.equal(buildClaimRequest(values, "Avería").reasonOther, null);
  });

  it("convierte sí/no y vacíos del tratamiento", () => {
    const treatment = buildTreatmentRequest({ ...newValues(), requiresCorrectiveAction: "si", customerSatisfied: "", rootCauseAnalysis: " " });
    assert.deepEqual([treatment.requiresCorrectiveAction, treatment.customerSatisfied, treatment.rootCauseAnalysis], [true, null, null]);
  });
});

describe("opciones y pasos", () => {
  it("sin permiso de tratar solo se ofrece dejar Calidad para después", () => {
    assert.deepEqual(qualityIntentOptions(false).map((o) => o.value), ["waive"]);
    assert.deepEqual(qualityIntentOptions(true).map((o) => o.value), ["fill", "waive"]);
  });

  it("incluye plantas inactivas solo si ya estaban ligadas", () => {
    const plants = [
      { id: 1, name: "A", isActive: true, country: "DO" },
      { id: 2, name: "B", isActive: false, country: "DO" },
    ] as never;
    assert.deepEqual(plantTileOptions(plants, []).map((o) => o.value), ["1"]);
    assert.deepEqual(plantTileOptions(plants, [{ id: 2 }] as never).map((o) => o.value), ["1", "2"]);
    assert.deepEqual(plantTileOptions(null, undefined), []);
  });

  it("lleva cada campo pendiente a su paso y línea", () => {
    assert.deepEqual(claimFieldLocation("claimDate"), { step: 1 });
    assert.deepEqual(claimFieldLocation("plantIds"), { step: 2 });
    assert.deepEqual(claimFieldLocation("lines.2.productId"), { step: 3, lineIndex: 2 });
    assert.deepEqual(claimFieldLocation("currency"), { step: 3 });
    assert.deepEqual(claimFieldLocation("customerSatisfied"), { step: 5 });
    assert.deepEqual(claimFieldLocation("description"), { step: 4 });
  });
});
