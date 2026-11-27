import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatDue, formatDueShort, parseTaskSort, taskCriteria, taskNarrowCount, taskScopeOptions, type TaskFilters } from "./taskListModel.ts";

const filters: TaskFilters = {
  view: "activas",
  search: "",
  departmentId: "todos",
  priority: "todos",
  status: "todos",
  chip: "todas",
  pageSize: 10,
  sort: { key: "actividad", dir: "desc" },
};

describe("taskCriteria", () => {
  it("«todas» y «todos» no filtran", () => {
    const criteria = taskCriteria(filters, "");
    assert.equal(criteria.chip, undefined);
    assert.equal(criteria.departmentId, undefined);
    assert.equal(criteria.priority, undefined);
    assert.equal(criteria.status, undefined);
    assert.equal(criteria.sort, "actividad");
  });

  it("pasa el chip y convierte el departamento a número", () => {
    const criteria = taskCriteria({ ...filters, chip: "vencidas", departmentId: "7" }, "lote");
    assert.equal(criteria.chip, "vencidas");
    assert.equal(criteria.departmentId, 7);
    assert.equal(criteria.search, "lote");
  });
});

describe("filtros y orden", () => {
  it("cuenta los filtros de la barra", () => {
    assert.equal(taskNarrowCount({ departmentId: "2", priority: "Alta", status: "todos" }), 2);
  });

  it("fuera de las activas solo ofrece todas y mías", () => {
    assert.deepEqual(taskScopeOptions("realizadas", undefined).map((option) => option.value), ["todas", "mias"]);
    assert.equal(taskScopeOptions("activas", undefined).length, 5);
  });

  it("lee el orden del menú y descarta lo inválido", () => {
    assert.deepEqual(parseTaskSort("limite:asc"), { key: "limite", dir: "asc" });
    assert.equal(parseTaskSort("limite"), null);
    assert.equal(parseTaskSort("limite:arriba"), null);
  });
});

describe("formatDue", () => {
  it("sin fecha o con fecha inválida muestra una raya", () => {
    assert.equal(formatDue(null), "—");
    assert.equal(formatDue("no-es-fecha"), "—");
  });

  it("al cierre del día no muestra la hora", () => {
    const value = "2026-11-20T23:59:59";
    assert.equal(
      formatDue(value),
      new Date(value).toLocaleDateString("es-DO", { day: "2-digit", month: "short", year: "numeric" }),
    );
  });
});

describe("formatDueShort", () => {
  const now = new Date(2026, 10, 27);

  it("omite el año en curso y conserva la hora", () => {
    const text = formatDueShort(new Date(2026, 10, 27, 21, 23).toISOString(), now);
    assert.match(text, /^27 nov, 9:23/);
    assert.doesNotMatch(text, /2026/);
  });

  it("con otro año muestra el año y no la hora", () => {
    assert.equal(formatDueShort(new Date(2027, 0, 5, 8, 0).toISOString(), now), "5 ene 2027");
  });
});
