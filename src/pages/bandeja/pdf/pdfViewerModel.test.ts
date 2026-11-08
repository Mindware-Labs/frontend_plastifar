import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clampScale, cycleIndex, fitScale, matchCounter, parseZoomPercent } from "./pdfViewerModel.ts";

describe("zoom", () => {
  it("limita la escala entre 25 % y 400 %", () => {
    assert.equal(clampScale(0.1), 0.25);
    assert.equal(clampScale(9), 4);
    assert.equal(clampScale(1.5), 1.5);
  });

  it("ajusta por el lado que primero se queda sin sitio", () => {
    assert.equal(fitScale({ width: 0, height: 0 }, { width: 800, height: 600 }), 0);
    assert.equal(fitScale({ width: 600, height: 800 }, { width: 1216, height: 840 }), 1);
    assert.equal(fitScale({ width: 600, height: 400 }, { width: 616, height: 1000 }), 1);
  });

  it("lee el porcentaje escrito", () => {
    assert.equal(parseZoomPercent("150"), 1.5);
    assert.equal(parseZoomPercent("0"), null);
    assert.equal(parseZoomPercent(""), null);
    assert.equal(parseZoomPercent(null), null);
  });
});

describe("búsqueda", () => {
  it("recorre las coincidencias dando la vuelta", () => {
    assert.equal(cycleIndex(2, 1, 3), 0);
    assert.equal(cycleIndex(0, -1, 3), 2);
  });

  it("muestra la posición o cero", () => {
    assert.equal(matchCounter(1, 5), "2/5");
    assert.equal(matchCounter(0, 0), "0");
  });
});
