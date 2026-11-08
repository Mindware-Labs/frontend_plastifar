import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bulkDeleteShortfall, catalogStatusTags } from "./catalogModel.ts";

describe("catalogStatusTags", () => {
  it("usa el sustantivo del catálogo y el singular cuando hay uno", () => {
    const [all, active, inactive] = catalogStatusTags({ all: 1, active: 1, inactive: 0 }, "veredicto", "veredictos");
    assert.equal(all.label, "veredicto");
    assert.equal(all.title, "Mostrar todos los veredictos");
    assert.equal(active.label, "activo");
    assert.equal(active.title, "Filtrar por veredictos activos");
    assert.equal(inactive.label, "inactivos");
    assert.equal(all.dot, undefined);
    assert.equal(inactive.dot, true);
  });
});

describe("bulkDeleteShortfall", () => {
  it("avisa solo si el borrado omitió elementos", () => {
    assert.equal(bulkDeleteShortfall("delete", { updatedCount: 3, totalRequested: 3 }), null);
    assert.equal(bulkDeleteShortfall("deactivate", { updatedCount: 1, totalRequested: 3 }), null);
    assert.match(bulkDeleteShortfall("delete", { updatedCount: 1, totalRequested: 3 }) ?? "", /^Se eliminaron 1 de 3\./);
  });
});
