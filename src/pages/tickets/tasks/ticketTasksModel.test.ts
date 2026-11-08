import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { TicketTaskCommentResponse, TicketTaskResponse } from "../../../types/api";
import {
  commentsLabel,
  commentsToggleTitle,
  isTaskPastDue,
  mergeTaskComment,
  taskFilterCounts,
  visibleTasks,
} from "./ticketTasksModel.ts";

function task(id: number, status: string, assignedStaffId: number | null = null, comments: number[] = []): TicketTaskResponse {
  return {
    id,
    status,
    assignedStaffId,
    dueDate: null,
    comments: comments.map((cid) => ({ id: cid }) as TicketTaskCommentResponse),
  } as unknown as TicketTaskResponse;
}

const tasks = [task(1, "Pendiente", 7), task(2, "Completada", 3), task(3, "Cancelada", 7), task(4, "EnProgreso")];

describe("filtros", () => {
  it("cuenta cada vista; las canceladas no son pendientes ni completadas", () => {
    assert.deepEqual(taskFilterCounts(tasks, 7), { all: 4, pending: 2, completed: 1, mine: 2 });
  });

  it("con el panel de comentarios abierto muestra solo esa tarea", () => {
    assert.deepEqual(visibleTasks(tasks, "pending", 7, null).map((t) => t.id), [1, 4]);
    assert.deepEqual(visibleTasks(tasks, "all", 7, 3).map((t) => t.id), [3]);
    assert.deepEqual(visibleTasks(tasks, "completed", 7, 1).map((t) => t.id), []);
  });
});

describe("vencimiento", () => {
  const now = new Date("2026-11-07T12:00:00Z");

  it("vence solo si no está completada y la fecha ya pasó", () => {
    assert.equal(isTaskPastDue({ status: "Pendiente", dueDate: "2026-11-06T12:00:00Z" }, now), true);
    assert.equal(isTaskPastDue({ status: "Completada", dueDate: "2026-11-06T12:00:00Z" }, now), false);
    assert.equal(isTaskPastDue({ status: "Pendiente", dueDate: null }, now), false);
  });
});

describe("comentarios", () => {
  it("suma el comentario nuevo a su tarea sin duplicarlo", () => {
    const added = { taskId: 1, comment: { id: 50 } as TicketTaskCommentResponse };
    const once = mergeTaskComment(tasks, added);
    assert.deepEqual(once[0].comments.map((c) => c.id), [50]);
    assert.equal(mergeTaskComment(once, added)[0].comments.length, 1);
    assert.equal(once[1], tasks[1]);
  });

  it("rotula el botón según cuántos hay y si se puede escribir", () => {
    assert.equal(commentsLabel(0), "Comentar");
    assert.equal(commentsLabel(1), "1 comentario");
    assert.equal(commentsToggleTitle(false, true, 2), "Ver y escribir comentarios (2)");
    assert.equal(commentsToggleTitle(false, false, 2), "Ver comentarios (2)");
    assert.equal(commentsToggleTitle(true, true, 2), "Cerrar panel de comentarios");
  });
});
