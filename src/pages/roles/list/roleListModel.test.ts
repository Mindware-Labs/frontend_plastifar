import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bulkOutcome, permissionCountLabel } from "./roleListModel.ts";

describe("lote", () => {
  it("avisa de omitidos al eliminar", () => {
    const out = bulkOutcome("delete", { updatedCount: 1, totalRequested: 3 });
    assert.equal(out.kind, "partial");
    assert.match((out as { message: string }).message, /Se eliminaron 1 de 3\. 2 omitidos/);
  });

  it("avisa de omitidos al activar o desactivar", () => {
    const out = bulkOutcome("activate", { updatedCount: 2, totalRequested: 3 });
    assert.deepEqual(out, {
      kind: "partial",
      message: "Se actualizaron 2 de 3. Los roles del sistema se omiten.",
    });
  });

  it("emite recibo cuando se aplica a todos", () => {
    assert.deepEqual(bulkOutcome("deactivate", { updatedCount: 1, totalRequested: 1 }), {
      kind: "done",
      title: "Roles desactivados",
      detail: "1 rol",
    });
    assert.equal((bulkOutcome("delete", { updatedCount: 2, totalRequested: 2 }) as { detail: string }).detail, "2 roles");
  });
});

describe("permisos", () => {
  it("usa singular solo con uno", () => {
    assert.equal(permissionCountLabel(1), "1 permiso");
    assert.equal(permissionCountLabel(0), "0 permisos");
  });
});
