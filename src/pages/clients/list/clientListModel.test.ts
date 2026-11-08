import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bulkReassignDetail, CHIP_KEYS, contactsCellKind, parseClientSortValue, salesRepName } from "./clientListModel.ts";

describe("criterios", () => {
  it("lee el orden del menú; sin «desc» es ascendente", () => {
    assert.deepEqual(parseClientSortValue("tickets:desc"), { key: "tickets", dir: "desc" });
    assert.deepEqual(parseClientSortValue("nombre"), { key: "nombre", dir: "asc" });
  });

  it("acepta en la URL solo las pastillas conocidas", () => {
    assert.deepEqual(CHIP_KEYS, ["todos", "activos", "inactivos", "sinVendedor"]);
  });
});

describe("filas", () => {
  it("resuelve el nombre del vendedor o nada", () => {
    const reps = [{ id: 3, name: "Ana Pérez" }];
    assert.equal(salesRepName(reps, 3), "Ana Pérez");
    assert.equal(salesRepName(reps, 9), null);
    assert.equal(salesRepName(reps, null), null);
  });

  it("muestra contactos, «en ficha» o ninguno", () => {
    const empty = { contactCount: 0, contactPersonName: null, phone: null, email: null };
    assert.equal(contactsCellKind({ ...empty, contactCount: 2 }), "count");
    assert.equal(contactsCellKind({ ...empty, phone: "809" }), "inFile");
    assert.equal(contactsCellKind(empty), "none");
  });
});

describe("lote", () => {
  it("cuenta los clientes actualizados en lote", () => {
    assert.equal(bulkReassignDetail(1), "1 cliente actualizado");
    assert.equal(bulkReassignDetail(4), "4 clientes actualizados");
  });
});
