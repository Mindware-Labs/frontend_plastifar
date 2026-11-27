import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assignmentPath, defaultDir, emptyTitle } from "./assignmentListModel.ts";

describe("listado de asignaciones", () => {
  it("lleva cada fila a su ticket, y las tareas a su pestaña", () => {
    assert.equal(assignmentPath({ kind: "ticket", ticketId: 7 }), "/tickets/7");
    assert.equal(assignmentPath({ kind: "task", ticketId: 7 }), "/tickets/7?tab=tareas");
  });

  it("ordena lo pendiente por urgencia y lo terminado por lo reciente", () => {
    assert.equal(defaultDir("pendientes"), "asc");
    assert.equal(defaultDir("vencidas"), "asc");
    assert.equal(defaultDir("terminadas"), "desc");
  });

  it("concuerda el género del aviso vacío", () => {
    assert.equal(emptyTitle("tickets", "vencidas"), "No tienes tickets vencidos.");
    assert.equal(emptyTitle("tareas", "terminadas"), "Todavía no tienes tareas terminadas.");
    assert.equal(emptyTitle("todos", "pendientes"), "No tienes asignaciones pendientes.");
  });
});
