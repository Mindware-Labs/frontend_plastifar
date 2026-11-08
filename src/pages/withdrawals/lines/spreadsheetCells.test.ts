import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cellInputClass, clampUnitPrice, normalizeUnit, sanitizeQuantity, showLinesTotal } from "./spreadsheetCells.ts";

describe("celdas de la planilla", () => {
  it("la cantidad acepta coma decimal e ignora lo que no es número", () => {
    assert.equal(sanitizeQuantity("2,5"), "2.5");
    assert.equal(sanitizeQuantity(""), "");
    assert.equal(sanitizeQuantity("2a"), null);
    assert.equal(sanitizeQuantity("1.2.3"), null);
  });

  it("la unidad va en mayúsculas y con tope de 5", () => {
    assert.equal(normalizeUnit("cajas1"), "CAJAS");
  });

  it("el precio deja un solo separador y los decimales que admite el servidor", () => {
    assert.equal(clampUnitPrice("1,23456"), "1.2345");
    assert.equal(clampUnitPrice("12a.5.6"), "12.56");
    assert.equal(clampUnitPrice("40"), "40");
  });

  it("muestra el total si suma algo o si hay algún precio, aunque sea cero", () => {
    assert.equal(showLinesTotal(0, [{ unitPrice: "" }]), false);
    assert.equal(showLinesTotal(0, [{ unitPrice: "0" }]), true);
    assert.equal(showLinesTotal(10, [{ unitPrice: "" }]), true);
  });

  it("marca la celda con error", () => {
    assert.match(cellInputClass(true, true, true), /border-brand-red\/70/);
    assert.match(cellInputClass(false), /w-full px-2/);
  });
});
