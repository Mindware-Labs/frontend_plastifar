import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  bulkCopy,
  bulkFieldError,
  bulkMissingItems,
  bulkReceipt,
  impactLabel,
  reasonIsLongEnough,
  selectionLabel,
  type BulkTaskValues,
} from "./bulkTaskModel.ts";

const values: BulkTaskValues = { staffId: "", priority: "Alta", status: "EnProgreso", comment: "", reason: "" };

describe("bulkCopy", () => {
  it("asignar sin colaborador desasigna y cancelar es peligroso", () => {
    assert.equal(bulkCopy("asignar", false).submitLabel, "Desasignar colaborador");
    assert.equal(bulkCopy("asignar", true).submitLabel, "Asignar colaborador");
    assert.equal(bulkCopy("cancelar", false).submitVariant, "danger");
    assert.equal(bulkCopy("estado", false).submitVariant, "primary");
  });
});

describe("validación", () => {
  it("completar pide comentario y cancelar un motivo de 5 caracteres", () => {
    assert.deepEqual(bulkMissingItems("completar", " ", "").map((i) => i.id), ["bulk-task-comment"]);
    assert.deepEqual(bulkMissingItems("cancelar", "", "corto").map((i) => i.id), []);
    assert.deepEqual(bulkMissingItems("cancelar", "", "cort").map((i) => i.id), ["bulk-task-reason"]);
    assert.deepEqual(bulkMissingItems("prioridad", "", ""), []);
  });

  it("explica bajo el campo qué falta al aplicar", () => {
    assert.equal(bulkFieldError("completar", "", ""), "El comentario de cierre es obligatorio.");
    assert.equal(bulkFieldError("cancelar", "", "  ab  "), "Ingresa un motivo explicativo de al menos 5 caracteres.");
    assert.equal(bulkFieldError("asignar", "", ""), null);
    assert.equal(reasonIsLongEnough(" abcde "), true);
  });
});

describe("textos", () => {
  it("cuenta las tareas seleccionadas", () => {
    assert.equal(selectionLabel(1), "1 tarea seleccionada");
    assert.equal(impactLabel(3), "Se aplicará la acción a 3 tareas seleccionadas.");
  });

  it("arma el aviso según la acción", () => {
    assert.deepEqual(bulkReceipt("prioridad", 2, values), {
      action: "bulk-prioridad-tareas",
      title: "Prioridad actualizada",
      detail: "2 tareas actualizadas a prioridad Alta",
    });
    assert.equal(bulkReceipt("asignar", 1, { ...values, staffId: "4" }).title, "Tareas asignadas");
    assert.equal(bulkReceipt("completar", 1, values).detail, "1 tarea completada exitosamente");
  });
});
