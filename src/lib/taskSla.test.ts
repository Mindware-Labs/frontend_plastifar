import assert from "node:assert/strict";
import { test } from "node:test";
import { slaState } from "./taskSla.ts";

const now = Date.parse("2026-11-27T12:00:00Z");

test("plazo de una tarea abierta", () => {
  assert.equal(slaState({ status: "Pendiente", dueDate: null }, now), "sinplazo");
  assert.equal(slaState({ status: "Pendiente", dueDate: "2026-11-27T11:00:00Z" }, now), "vencida");
  assert.equal(slaState({ status: "Pendiente", dueDate: "2026-11-27T13:00:00Z", isDueSoon: true }, now), "porvencer");
  assert.equal(slaState({ status: "EnProgreso", dueDate: "2026-11-30T00:00:00Z" }, now), "enplazo");
});

test("plazo de una tarea realizada o cancelada", () => {
  const dueDate = "2026-11-26T00:00:00Z";
  assert.equal(slaState({ status: "Completada", dueDate, completedAt: "2026-11-25T00:00:00Z" }, now), "cumplida");
  assert.equal(slaState({ status: "Completada", dueDate, completedAt: "2026-11-27T00:00:00Z" }, now), "fueradeplazo");
  assert.equal(slaState({ status: "Cancelada", dueDate }, now), null);
});

