import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseWithdrawalListState,
  withdrawalCriteria,
  withdrawalExportDetail,
  withdrawalNarrowCount,
  withdrawalReturnSnapshot,
  type WithdrawalFilters,
} from "./withdrawalListModel.ts";

const filters: WithdrawalFilters = {
  search: "",
  clientId: "",
  sellerId: "",
  reason: "",
  from: "",
  to: "",
  chip: "todas",
  pageSize: 10,
  sort: { key: "fecha", dir: "desc" },
};

describe("withdrawalCriteria", () => {
  it("no filtra estado con «todas» ni con un estado desconocido", () => {
    assert.equal(withdrawalCriteria(filters, "").status, undefined);
    assert.equal(withdrawalCriteria({ ...filters, chip: "Inventado" as never }, "").status, undefined);
    assert.equal(withdrawalCriteria({ ...filters, chip: "Aprobado" }, "").status, "Aprobado");
  });

  it("el autor se envía como quien la registró", () => {
    const criteria = withdrawalCriteria({ ...filters, sellerId: "8", clientId: "3", reason: "Por cambio" }, "caja");
    assert.equal(criteria.requestedByStaffId, 8);
    assert.equal(criteria.clientId, 3);
    assert.equal(criteria.reason, "Por cambio");
    assert.equal(criteria.search, "caja");
  });
});

describe("filtros y regreso", () => {
  it("cuenta cada filtro del panel por separado", () => {
    assert.equal(withdrawalNarrowCount({ clientId: "1", sellerId: "", reason: "x", from: "2026-11-01", to: "2026-11-02" }), 4);
  });

  it("acepta el estado guardado aunque el chip no sea conocido", () => {
    assert.equal(parseWithdrawalListState({ chip: "Otro" }).chip, "Otro");
    assert.deepEqual(parseWithdrawalListState({ sortKey: "valor", sortDir: "asc" }).sort, { key: "valor", dir: "asc" });
  });

  it("arma el regreso con el número y el cliente", () => {
    const snapshot = withdrawalReturnSnapshot({ number: "RET-1", clientName: "Plásticos SA" }, filters, 2, 5, 40);
    assert.equal(snapshot.bannerDetail, "RET-1 · Plásticos SA");
    assert.equal(snapshot.listState.page, 2);
    assert.equal(snapshot.listState.summaryId, 5);
  });

  it("cuenta las solicitudes exportadas", () => {
    assert.equal(withdrawalExportDetail(1), "1 solicitud en el archivo");
    assert.equal(withdrawalExportDetail(3), "3 solicitudes en el archivo");
  });
});
