import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bulkFailureMessage, canManageStaff, STAFF_COLUMNS, staffFullName } from "./staffListModel.ts";

describe("staffListModel", () => {
  it("ordena las columnas por identidad antes que contacto", () => {
    assert.deepEqual(
      STAFF_COLUMNS.map((column) => column.key),
      ["nombre", "departamento", "correo", "rol", "estado"],
    );
  });

  it("une nombre y apellido", () => {
    assert.equal(staffFullName({ firstName: "Ana", lastName: "Pérez" }), "Ana Pérez");
  });

  it("solo un administrador gestiona, y nunca su propia fila", () => {
    assert.equal(canManageStaff({ id: 4 }, true, 7), true);
    assert.equal(canManageStaff({ id: 7 }, true, 7), false);
    assert.equal(canManageStaff({ id: 4 }, false, 7), false);
  });

  it("nombra a quienes quedaron fuera del lote", () => {
    assert.equal(bulkFailureMessage([]), null);
    assert.equal(bulkFailureMessage(["Ana"]), "No se pudo completar la acción sobre Ana. El resto sí se aplicó.");
    assert.equal(
      bulkFailureMessage(["Ana", "Luis"]),
      "No se pudo completar la acción sobre 2 colaboradores: Ana, Luis. El resto sí se aplicó.",
    );
  });
});
