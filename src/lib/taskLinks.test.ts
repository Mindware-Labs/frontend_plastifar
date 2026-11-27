import assert from "node:assert/strict";
import { test } from "node:test";
import { taskHref } from "./taskLinks.ts";

test("una tarea con ticket abre su lugar en el ticket y las demás su ficha", () => {
  assert.equal(taskHref({ id: 3, ticketId: 4, ticketNumber: "PLT-000004" }), "/tickets/4?tab=tareas&tarea=3");
  assert.equal(taskHref({ id: 2, ticketId: null, ticketNumber: null }), "/tareas/2");
  assert.equal(taskHref({ id: 5, ticketId: 9, ticketNumber: null }), "/tareas/5");
});
