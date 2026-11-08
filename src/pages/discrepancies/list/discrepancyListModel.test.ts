import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  discrepancyCriteria,
  discrepancyExportDetail,
  discrepancyNarrowCount,
  discrepancyReturnSnapshot,
  parseDiscrepancyListState,
  type DiscrepancyFilters,
} from "./discrepancyListModel.ts";

const filters: DiscrepancyFilters = {
  search: "",
  clientId: "todos",
  from: "",
  to: "",
  chip: "todas",
  pageSize: 10,
  sort: { key: "fecha", dir: "desc" },
};

describe("discrepancyCriteria", () => {
  it("«hallazgo» se pide como filtro propio, no como estado", () => {
    assert.equal(discrepancyCriteria({ ...filters, chip: "hallazgo" }, "").status, "hallazgo");
    assert.equal(discrepancyCriteria({ ...filters, chip: "Aprobada" }, "").status, "Aprobada");
    assert.equal(discrepancyCriteria(filters, "").status, undefined);
  });

  it("el cliente «todos» no filtra", () => {
    assert.equal(discrepancyCriteria(filters, "").clientId, undefined);
    assert.equal(discrepancyCriteria({ ...filters, clientId: "9" }, "").clientId, 9);
  });
});

describe("filtros y regreso", () => {
  it("cuenta cliente y cada fecha", () => {
    assert.equal(discrepancyNarrowCount({ clientId: "3", from: "2026-11-01", to: "" }), 2);
  });

  it("lee el estado guardado", () => {
    assert.deepEqual(parseDiscrepancyListState({ clientId: "3", sortKey: "ticket", sortDir: "asc", pageSize: 20 }), {
      clientId: "3",
      pageSize: 20,
      sort: { key: "ticket", dir: "asc" },
    });
  });

  it("arma el regreso al listado", () => {
    const snapshot = discrepancyReturnSnapshot({ number: "DIS-4", clientName: "Plásticos SA" }, filters, 1, 4, 0);
    assert.equal(snapshot.listPath, "/discrepancias");
    assert.equal(snapshot.bannerDetail, "DIS-4 · Plásticos SA");
  });

  it("cuenta las investigaciones exportadas", () => {
    assert.equal(discrepancyExportDetail(1), "1 investigación en el archivo");
  });
});
