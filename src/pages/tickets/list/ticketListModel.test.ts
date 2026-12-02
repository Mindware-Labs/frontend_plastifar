import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  bulkResultDetail,
  cardDepartmentLabel,
  clientDotColor,
  pageSelectionState,
  parseArrival,
  parseFilterKey,
  parseSortValue,
  togglePageSelection,
} from "./ticketListModel.ts";

describe("parseSortValue", () => {
  it("separa clave y dirección", () => {
    assert.deepEqual(parseSortValue("sla:asc"), { key: "sla", dir: "asc" });
  });

  it("rechaza direcciones desconocidas o valores vacíos", () => {
    assert.equal(parseSortValue("sla:arriba"), null);
    assert.equal(parseSortValue(""), null);
  });
});

describe("parseFilterKey", () => {
  it("acepta las vistas del tablero y descarta lo demás", () => {
    assert.equal(parseFilterKey("vencidos"), "vencidos");
    assert.equal(parseFilterKey("por-vencer"), "por-vencer");
    assert.equal(parseFilterKey("cualquier-cosa"), null);
    assert.equal(parseFilterKey(null), null);
  });
});

describe("parseArrival", () => {
  const none = { filter: "todos", staffId: null, channel: null, fromDate: null, topicId: null, includeHistory: false };

  it("lee todos los parámetros juntos", () => {
    const query = "origen=todos&responsable=7&estado=vencidos&canal=Telefono&desde=2026-11-02&tema=3";
    assert.deepEqual(parseArrival(new URLSearchParams(query)), {
      filter: "vencidos",
      staffId: 7,
      channel: "Telefono",
      fromDate: "2026-11-02",
      topicId: 3,
      includeHistory: true,
    });
  });

  it("acepta las vistas nuevas y se activa con un solo parámetro", () => {
    for (const filter of ["en-curso", "espera-en-plazo", "reenvio", "vivos"]) {
      assert.deepEqual(parseArrival(new URLSearchParams({ estado: filter })), { ...none, filter });
    }
    assert.deepEqual(parseArrival(new URLSearchParams("canal=Portal")), { ...none, channel: "Portal" });
  });

  it("descarta valores inválidos y no se activa sin parámetros propios", () => {
    const query = "estado=toString&responsable=abc&canal=Fax&desde=2026-02-30&tema=-1";
    assert.deepEqual(parseArrival(new URLSearchParams(query)), none);
    assert.equal(parseArrival(new URLSearchParams("tab=notas")), null);
  });
});

describe("tarjeta", () => {
  it("da siempre el mismo color al mismo cliente", () => {
    assert.equal(clientDotColor("Plásticos SA"), clientDotColor("Plásticos SA"));
    assert.match(clientDotColor("Otro"), /^bg-/);
  });

  it("prefiere la ruta jerárquica del departamento", () => {
    const paths = new Map([[3, "Ventas › Norte"]]);
    assert.equal(cardDepartmentLabel({ departmentId: 3, departmentName: "Norte" }, paths), "Ventas › Norte");
    assert.equal(cardDepartmentLabel({ departmentId: 4, departmentName: "Sur" }, paths), "Sur");
    assert.equal(cardDepartmentLabel({ departmentId: null, departmentName: "Sin departamento" }, paths), null);
  });
});

describe("selección de la página", () => {
  it("distingue ninguna, parte y toda", () => {
    assert.equal(pageSelectionState([], new Set([1])), false);
    assert.equal(pageSelectionState([1, 2], new Set([2])), "mixed");
    assert.equal(pageSelectionState([1, 2], new Set([1, 2, 9])), true);
  });

  it("marcar o desmarcar la página respeta lo de otras páginas", () => {
    assert.deepEqual([...togglePageSelection(new Set([9]), [1, 2], false)].sort(), [1, 2, 9]);
    assert.deepEqual([...togglePageSelection(new Set([1, 2, 9]), [1, 2], true)], [9]);
  });
});

describe("bulkResultDetail", () => {
  it("cuenta los omitidos cuando no se actualizaron todos", () => {
    assert.equal(
      bulkResultDetail({ updatedCount: 3, totalRequested: 5 }),
      "3 de 5 · 2 omitidos por estar cerrados o sin permiso",
    );
    assert.equal(bulkResultDetail({ updatedCount: 1, totalRequested: 1 }), "1 ticket");
    assert.equal(bulkResultDetail({ updatedCount: 4, totalRequested: 4 }), "4 tickets");
  });
});
