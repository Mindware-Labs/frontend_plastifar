import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  attachmentsFormData,
  completeMissingItems,
  completionFormData,
  defaultUpdateMode,
  openStatusOf,
  progressMissingItems,
  updateModeDescription,
} from "./taskUpdateModel.ts";

describe("modo y estado", () => {
  it("sin permiso para comentar empieza en completar", () => {
    assert.equal(defaultUpdateMode(true), "progress");
    assert.equal(defaultUpdateMode(false), "complete");
  });

  it("propone «En progreso» si la tarea no estaba abierta", () => {
    assert.equal(openStatusOf("Pendiente"), "Pendiente");
    assert.equal(openStatusOf("EnProgreso"), "EnProgreso");
    assert.equal(openStatusOf("Completada"), "EnProgreso");
  });

  it("explica qué pasa en cada modo", () => {
    assert.match(updateModeDescription("progress"), /sigue abierta/);
    assert.match(updateModeDescription("complete"), /queda sellado/);
  });
});

describe("validación", () => {
  it("pide texto en el avance y en el cierre", () => {
    assert.deepEqual(progressMissingItems("  ").map((i) => i.id), ["task-update-note"]);
    assert.deepEqual(progressMissingItems("Llamé al cliente"), []);
    assert.deepEqual(completeMissingItems("").map((i) => i.id), ["task-complete-comment"]);
  });
});

describe("cuerpos multipart", () => {
  it("adjunta todos los archivos y recorta el comentario de cierre", () => {
    const files = [new File(["a"], "a.pdf"), new File(["b"], "b.pdf")];
    assert.equal(attachmentsFormData(files).getAll("Files").length, 2);
    const completion = completionFormData("  Listo  ", files);
    assert.equal(completion.get("Comment"), "Listo");
    assert.equal(completion.getAll("Files").length, 2);
  });
});
