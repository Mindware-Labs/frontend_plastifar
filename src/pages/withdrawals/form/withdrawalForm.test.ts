import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { WithdrawalLineDraft } from "../WithdrawalLinesSpreadsheet";
import { applyWithdrawalDraft } from "./withdrawalDraft.ts";
import {
  initialWithdrawalLines,
  lineFieldErrors,
  packDetailError,
  parseOptionalPrice,
  parsePositiveDecimal,
  unitPriceError,
  withdrawalLinesTotal,
} from "./withdrawalLines.ts";
import { buildWithdrawalRequest, withdrawalSnapshot } from "./withdrawalRequest.ts";
import { validateLinesStep, validateRequestStep, validateWithdrawal } from "./withdrawalValidation.ts";

function line(partial: Partial<WithdrawalLineDraft> & { key: number }): WithdrawalLineDraft {
  return { productId: "5", quantity: "2", quantityUnit: "CAJ", packDetail: "", unitPrice: "", ...partial };
}

const TODAY = "2026-11-07";
const validFields = { hasTicket: true, requestDate: "2026-11-01", reason: "Por cambio", currency: "DOP" };

describe("números de los renglones", () => {
  it("acepta coma decimal y exige cantidades positivas", () => {
    assert.equal(parsePositiveDecimal("2,5"), 2.5);
    assert.equal(parsePositiveDecimal("0"), null);
    assert.equal(parsePositiveDecimal(" "), null);
  });

  it("el precio es opcional pero no negativo", () => {
    assert.deepEqual(parseOptionalPrice(""), { valid: true, value: null });
    assert.deepEqual(parseOptionalPrice("0"), { valid: true, value: 0 });
    assert.deepEqual(parseOptionalPrice("-1"), { valid: false, value: null });
    assert.equal(unitPriceError("-1"), "Precio cero o mayor.");
    assert.match(unitPriceError("2000000000") ?? "", /^Precio máximo/);
  });

  it("limita el detalle de empaque", () => {
    assert.equal(packDetailError("A".repeat(20)), undefined);
    assert.match(packDetailError("A".repeat(21)) ?? "", /^Máximo 20/);
  });

  it("suma cantidad por precio de los renglones con precio", () => {
    assert.equal(withdrawalLinesTotal([line({ key: 1, quantity: "2", unitPrice: "10" }), line({ key: 2 })]), 20);
  });
});

describe("renglones iniciales", () => {
  it("sin solicitud ni migración propone uno por producto del ticket", () => {
    const lines = initialWithdrawalLines({
      ticketProducts: [{ productId: 9, productCode: "P9", productName: "Funda" } as never],
    });
    assert.equal(lines.length, 1);
    assert.equal(lines[0].productId, "9");
    assert.equal(lines[0].productLabel, "P9 · Funda");
  });

  it("los migrados mandan sobre los productos del ticket", () => {
    const lines = initialWithdrawalLines({
      initialLines: [{ productId: "3", quantity: "1", quantityUnit: "", packDetail: "", unitPrice: "4" }],
      ticketProducts: [{ productId: 9, productCode: "P9", productName: "Funda" } as never],
    });
    assert.deepEqual(
      lines.map((l) => [l.productId, l.unitPrice]),
      [["3", "4"]],
    );
  });

  it("siempre deja al menos un renglón vacío", () => {
    assert.equal(initialWithdrawalLines({ ticketProducts: [] }).length, 1);
  });
});

describe("validación", () => {
  it("marca cada campo pendiente del renglón", () => {
    const errors = lineFieldErrors(line({ key: 1, productId: "", quantity: "0", quantityUnit: "CAJAS1" }));
    assert.deepEqual(Object.keys(errors).sort(), ["productId", "quantity", "quantityUnit"]);
  });

  it("el paso 1 rechaza fechas futuras y conserva los errores de renglones", () => {
    const previous = { lines: "x", byLine: { 7: { quantity: "y" } } };
    const { errors, ok } = validateRequestStep(previous, { ...validFields, requestDate: "2026-12-01" }, TODAY);
    assert.equal(ok, false);
    assert.equal(errors.requestDate, "La fecha de la solicitud no puede ser futura.");
    assert.equal(errors.lines, "x");
    assert.deepEqual(errors.byLine, { 7: { quantity: "y" } });
  });

  it("el paso 2 rehace los renglones, conserva la solicitud y señala el primero con error", () => {
    const previous = { ticketId: "t", byLine: { 99: { quantity: "viejo" } } };
    const lines = [line({ key: 1 }), line({ key: 2, quantity: "" }), line({ key: 3, productId: "" })];
    const { errors, ok, badLineKey } = validateLinesStep(previous, lines);
    assert.equal(ok, false);
    assert.equal(badLineKey, 2);
    assert.equal(errors.ticketId, "t");
    assert.deepEqual(Object.keys(errors.byLine), ["2", "3"]);
  });

  it("el envío completo indica el primer paso con pendientes", () => {
    assert.equal(validateWithdrawal({ ...validFields, hasTicket: false }, [line({ key: 1 })], TODAY).firstErrorStep, 1);
    assert.equal(validateWithdrawal(validFields, [line({ key: 1, quantityUnit: "" })], TODAY).firstErrorStep, 2);
    assert.equal(validateWithdrawal(validFields, [], TODAY).errors.lines, "Debes incluir al menos un renglón de producto.");
    assert.equal(validateWithdrawal(validFields, [line({ key: 1 })], TODAY).firstErrorStep, null);
  });
});

describe("solicitud", () => {
  it("normaliza unidades y empaque, y omite la moneda sin precios", () => {
    const request = buildWithdrawalRequest({
      requestDate: "2026-11-01",
      reason: "Por cambio",
      errorOrigin: "",
      currency: "USD",
      lines: [line({ key: 1, quantity: "1,5", quantityUnit: " caj ", packDetail: " x12 " })],
    });
    assert.equal(request.currency, null);
    assert.equal(request.errorOrigin, null);
    assert.deepEqual(request.lines[0], { productId: 5, quantity: 1.5, quantityUnit: "CAJ", packDetail: "X12", unitPrice: null });
  });

  it("con algún precio envía la moneda y el origen válido", () => {
    const request = buildWithdrawalRequest({
      requestDate: "2026-11-01",
      reason: "Por devolución",
      errorOrigin: "Almacén",
      currency: "USD",
      lines: [line({ key: 1, unitPrice: "3" })],
    });
    assert.equal(request.currency, "USD");
    assert.equal(request.errorOrigin, "Almacén");
  });

  it("la huella ignora claves y etiquetas de renglón", () => {
    const base = { selectedTicketId: "", requestDate: "d", reason: "Por cambio" as const, errorOrigin: "", currency: "DOP" };
    assert.equal(
      withdrawalSnapshot({ ...base, lines: [line({ key: 1, productLabel: "A" })] }),
      withdrawalSnapshot({ ...base, lines: [line({ key: 2, productLabel: "B" })] }),
    );
  });
});

describe("applyWithdrawalDraft", () => {
  it("aplica solo los campos con la forma esperada", () => {
    const calls: string[] = [];
    applyWithdrawalDraft(
      { step: 3, requestDate: "2026-10-01", reason: "Otro" as never, currency: "USD", lines: [{ productId: "4" }] },
      {
        setStep: () => calls.push("step"),
        setRequestDate: (v) => calls.push(`date:${v}`),
        setReason: () => calls.push("reason"),
        setErrorOrigin: () => calls.push("origin"),
        setCurrency: (v) => calls.push(`currency:${v}`),
        setLines: (lines) => calls.push(`lines:${lines.length}:${lines[0].productId}:${lines[0].quantity}`),
      },
    );
    assert.deepEqual(calls, ["date:2026-10-01", "currency:USD", "lines:1:4:"]);
  });
});
