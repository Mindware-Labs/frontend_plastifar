import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EMPTY_NARROW_FILTERS, hcaCriteria, hcaListState, narrowFiltersCount, parseHcaListState, type HcaFilters } from "./hcaListModel.ts";

const filters: HcaFilters = {
  search: " rotura ",
  ...EMPTY_NARROW_FILTERS,
  chip: "todas",
  pageSize: 10,
  sort: { key: "fecha", dir: "desc" },
};

describe("hcaCriteria", () => {
  it("omite lo que está en «todos» y usa la búsqueda ya depurada", () => {
    assert.deepEqual(hcaCriteria(filters, "rotura"), {
      pageSize: 10,
      search: "rotura",
      clientId: undefined,
      productId: undefined,
      plantId: undefined,
      productLineId: undefined,
      from: undefined,
      to: undefined,
      status: undefined,
      sort: "fecha",
      dir: "desc",
    });
  });

  it("convierte ids y estado", () => {
    const criteria = hcaCriteria({ ...filters, clientId: "4", productId: "17", plantId: "2", chip: "Cerrada" }, "");
    assert.equal(criteria.clientId, 4);
    assert.equal(criteria.productId, 17);
    assert.equal(criteria.plantId, 2);
    assert.equal(criteria.status, "Cerrada");
    assert.equal(criteria.search, undefined);
  });
});

describe("filtros del panel", () => {
  it("cuenta el rango de fechas una sola vez", () => {
    assert.equal(narrowFiltersCount(EMPTY_NARROW_FILTERS), 0);
    assert.equal(narrowFiltersCount({ ...EMPTY_NARROW_FILTERS, clientId: "3", from: "2026-11-01", to: "2026-11-05" }), 2);
    assert.equal(narrowFiltersCount({ ...EMPTY_NARROW_FILTERS, clientId: "3", productId: "17" }), 2);
  });
});

describe("regreso desde la ficha", () => {
  it("guarda y vuelve a leer el estado del listado", () => {
    const saved = hcaListState({ ...filters, productId: "17", chip: "En análisis" }, 3, 77);
    assert.equal(saved.page, 3);
    assert.equal(saved.summaryId, 77);
    const restored = parseHcaListState(saved);
    assert.equal(restored.productId, "17");
    assert.equal(restored.chip, "En análisis");
    assert.deepEqual(restored.sort, { key: "fecha", dir: "desc" });
  });

  it("ignora valores con forma inesperada", () => {
    const restored = parseHcaListState({ chip: "Inventada", productId: 17, sortKey: "fecha", sortDir: "arriba", pageSize: "10" });
    assert.deepEqual(restored, {});
  });
});
