import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assignmentPath, defaultDir, emptyTitle, nextDir } from "./assignmentListModel.ts";

describe("listado de asignaciones", () => {
  it("lleva cada fila a su ticket, y las tareas a su pestaña", () => {
    assert.equal(assignmentPath({ kind: "ticket", ticketId: 7 }), "/tickets/7");
    assert.equal(assignmentPath({ kind: "task", ticketId: 7 }), "/tickets/7?tab=tareas");
  });

  it("deja lo pendiente por asignación reciente y lo terminado por cierre reciente", () => {
    assert.equal(defaultDir("pendientes"), null);
    assert.equal(defaultDir("vencidas"), null);
    assert.equal(defaultDir("terminadas"), "desc");
  });

  it("vuelve al orden por asignación tras recorrer la fecha límite", () => {
    assert.equal(nextDir("pendientes", null), "asc");
    assert.equal(nextDir("pendientes", "asc"), "desc");
    assert.equal(nextDir("pendientes", "desc"), "");
    assert.equal(nextDir("terminadas", "desc"), "asc");
  });

  it("concuerda el género del aviso vacío", () => {
    assert.equal(emptyTitle("tickets", "vencidas"), "No tienes tickets vencidos.");
    assert.equal(emptyTitle("tareas", "terminadas"), "Todavía no tienes tareas terminadas.");
    assert.equal(emptyTitle("todos", "pendientes"), "No tienes asignaciones pendientes.");
  });
});
