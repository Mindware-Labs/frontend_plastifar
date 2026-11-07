import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getAvailableTransitions, getUpdateCategory } from "./ticketTransitions.ts";

describe("getAvailableTransitions", () => {
  it("desde Abierto se puede pausar, completar o cancelar", () => {
    assert.deepEqual(
      getAvailableTransitions("Abierto").map((t) => t.target),
      ["En espera del cliente", "Solucionado", "Cancelado"],
    );
  });

  it("en espera solo se reanuda o se cancela", () => {
    assert.deepEqual(
      getAvailableTransitions("En espera del cliente").map((t) => t.category),
      ["otro", "cancelar"],
    );
  });

  it("solucionado solo se reabre", () => {
    const [only, ...rest] = getAvailableTransitions("Solucionado");
    assert.equal(only.label, "Reabrir ticket");
    assert.equal(rest.length, 0);
  });

  it("cancelado y cerrado no admiten transiciones", () => {
    assert.equal(getAvailableTransitions("Cancelado").length, 0);
    assert.equal(getAvailableTransitions("Cerrado").length, 0);
  });

  it("solo cancelar se marca como peligrosa", () => {
    const danger = getAvailableTransitions("Abierto").filter((t) => t.danger);
    assert.deepEqual(danger.map((t) => t.target), ["Cancelado"]);
  });
});

describe("getUpdateCategory", () => {
  it("se deriva del estado actual y el destino", () => {
    assert.equal(getUpdateCategory("Reenvío de producto", "Solucionado"), "veredicto");
    assert.equal(getUpdateCategory("Solucionado", "Abierto"), "otro");
  });

  it("es undefined si el destino no es válido desde el estado actual", () => {
    assert.equal(getUpdateCategory("Solucionado", "Solucionado"), undefined);
  });
});
