import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PermissionKey } from "../../../lib/permissions";
import type { TaskComment, TaskEvent } from "../../../types/tasks";
import {
  buildTaskTimeline,
  canReadTaskForms,
  canUpdateTask,
  formatTaskDue,
  isTaskClosed,
  isTaskDetailTab,
  isTaskFormsTab,
  taskNotesEmptyCopy,
  taskStatusDotClass,
  toTaskNoteThreadItems,
} from "./taskDetailModel.ts";

function event(id: number, createdAt: string, eventType: TaskEvent["eventType"] = "CambioEstado"): TaskEvent {
  return { id, eventType, actorStaffId: 1, actorName: "Ana", details: "", createdAt };
}

function comment(id: number, createdAt: string, parentId?: number | null): TaskComment {
  return { id, authorStaffId: 7, authorName: "Luis", comment: `nota ${id}`, createdAt, parentId };
}

describe("isTaskDetailTab", () => {
  it("acepta solo las pestañas de la ficha", () => {
    assert.equal(isTaskDetailTab("notas"), true);
    assert.equal(isTaskDetailTab("reclamacion"), true);
    assert.equal(isTaskDetailTab("conversacion"), false);
    assert.equal(isTaskDetailTab(null), false);
  });

  it("agrupa formularios y reclamación como una sola pestaña", () => {
    assert.equal(isTaskFormsTab("formularios"), true);
    assert.equal(isTaskFormsTab("reclamacion"), true);
    assert.equal(isTaskFormsTab("datos"), false);
  });
});

describe("estado de la tarea", () => {
  it("considera cerradas las completadas y canceladas", () => {
    assert.equal(isTaskClosed("Completada"), true);
    assert.equal(isTaskClosed("Cancelada"), true);
    assert.equal(isTaskClosed("EnProgreso"), false);
  });

  it("permite actualizar si está abierta y se puede completar o comentar", () => {
    assert.equal(canUpdateTask({ status: "Pendiente", canComplete: false, canComment: true }), true);
    assert.equal(canUpdateTask({ status: "Pendiente", canComplete: false, canComment: false }), false);
    assert.equal(canUpdateTask({ status: "Completada", canComplete: true, canComment: true }), false);
  });

  it("pinta el punto de estado con el color de cada fase", () => {
    assert.equal(taskStatusDotClass("Completada"), "bg-emerald-500");
    assert.equal(taskStatusDotClass("Cancelada"), "bg-zinc-400");
    assert.equal(taskStatusDotClass("EnProgreso"), "bg-amber-500");
    assert.equal(taskStatusDotClass("Pendiente"), "bg-blue-500");
  });
});

describe("canReadTaskForms", () => {
  const only = (allowed: PermissionKey, dept?: number) => (permission: PermissionKey, departmentId?: number) =>
    permission === allowed && (dept === undefined || departmentId === dept);

  it("acota las reclamaciones al departamento de la tarea", () => {
    assert.equal(canReadTaskForms(only("claims.read", 4), 4), true);
    assert.equal(canReadTaskForms(only("claims.read", 4), 5), false);
  });

  it("basta con cualquier otro formulario", () => {
    assert.equal(canReadTaskForms(only("quality.read"), 9), true);
    assert.equal(canReadTaskForms(() => false, 9), false);
  });
});

describe("buildTaskTimeline", () => {
  it("entrelaza eventos y notas por fecha sin el evento de comentario", () => {
    const timeline = buildTaskTimeline({
      events: [
        event(1, "2026-11-01T10:00:00Z", "Creacion"),
        event(2, "2026-11-02T10:00:00Z", "Comentario"),
        event(3, "2026-11-04T10:00:00Z"),
      ],
      comments: [comment(10, "2026-11-03T10:00:00Z"), comment(11, "2026-11-01T09:00:00Z")],
    });
    assert.deepEqual(
      timeline.map((item) => `${item.kind}:${item.data.id}`),
      ["comment:11", "event:1", "comment:10", "event:3"],
    );
  });

  it("ante empate deja el evento antes que la nota", () => {
    const at = "2026-11-05T08:00:00Z";
    const timeline = buildTaskTimeline({ events: [event(1, at)], comments: [comment(2, at)] });
    assert.deepEqual(timeline.map((item) => item.kind), ["event", "comment"]);
  });
});

describe("formatTaskDue", () => {
  it("avisa cuando no hay fecha o no es válida", () => {
    assert.equal(formatTaskDue(null), "Sin fecha límite");
    assert.equal(formatTaskDue("no-es-fecha"), "Sin fecha límite");
  });

  it("omite la hora en fechas de medianoche o fin de día", () => {
    assert.equal(formatTaskDue("2026-11-07T00:00:00").includes(":"), false);
    assert.equal(formatTaskDue("2026-11-07T23:59:59").includes(":"), false);
    assert.equal(formatTaskDue("2026-11-07T15:30:00").includes(":"), true);
  });
});

describe("notas", () => {
  it("adapta los comentarios al hilo de notas internas", () => {
    assert.deepEqual(toTaskNoteThreadItems([comment(5, "2026-11-01T10:00:00Z", 3), comment(6, "2026-11-02T10:00:00Z")]), [
      { id: 5, parentId: 3, authorStaffId: 7, authorName: "Luis", body: "nota 5", createdAt: "2026-11-01T10:00:00Z" },
      { id: 6, parentId: null, authorStaffId: 7, authorName: "Luis", body: "nota 6", createdAt: "2026-11-02T10:00:00Z" },
    ]);
  });

  it("explica el vacío según cómo terminó la tarea", () => {
    assert.equal(taskNotesEmptyCopy("Pendiente").title, "Nada anotado todavía");
    assert.match(taskNotesEmptyCopy("Completada").body, /se completó/);
    assert.match(taskNotesEmptyCopy("Cancelada").body, /fue cancelada/);
  });
});
