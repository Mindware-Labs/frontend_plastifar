import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  bulkDeleteShortfall,
  hasToolbarFilters,
  isFilteredList,
  motivoCriteria,
  priorityBadgeClass,
  type MotivoFilters,
} from "./motivoListModel.ts";

const filters: MotivoFilters = { search: "", status: "todos", departmentId: "todos", priority: "todas", pageSize: 10 };

describe("motivoCriteria", () => {
  it("«todos» y «todas» no filtran", () => {
    const criteria = motivoCriteria(filters, "");
    assert.equal(criteria.departmentId, undefined);
    assert.equal(criteria.priority, undefined);
    assert.equal(criteria.search, undefined);
    assert.equal(criteria.status, "todos");
  });

  it("pasa departamento, prioridad y búsqueda", () => {
    const criteria = motivoCriteria({ ...filters, departmentId: 4, priority: "Alta" }, "garantía");
    assert.equal(criteria.departmentId, 4);
    assert.equal(criteria.priority, "Alta");
    assert.equal(criteria.search, "garantía");
  });
});

describe("filtros activos", () => {
  it("el estado de la cabecera no cuenta para «Limpiar»", () => {
    assert.equal(hasToolbarFilters({ ...filters, status: "activos" }), false);
    assert.equal(hasToolbarFilters({ ...filters, priority: "Baja" }), true);
  });

  it("la lista vacía cuenta el estado y la búsqueda ya aplicada", () => {
    assert.equal(isFilteredList({ ...filters, status: "inactivos" }, ""), true);
    assert.equal(isFilteredList({ ...filters, search: "x" }, ""), false);
  });
});

describe("priorityBadgeClass", () => {
  it("una prioridad desconocida se pinta como Normal", () => {
    assert.equal(priorityBadgeClass("Rara"), priorityBadgeClass("Normal"));
  });
});

describe("bulkDeleteShortfall", () => {
  it("avisa solo si el borrado omitió motivos", () => {
    assert.equal(bulkDeleteShortfall("delete", { updatedCount: 3, totalRequested: 3 }), null);
    assert.equal(bulkDeleteShortfall("deactivate", { updatedCount: 1, totalRequested: 3 }), null);
    assert.match(bulkDeleteShortfall("delete", { updatedCount: 1, totalRequested: 3 }) ?? "", /^Se eliminaron 1 de 3\./);
  });
});
