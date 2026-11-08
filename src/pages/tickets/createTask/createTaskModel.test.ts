import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assigneeLabel,
  assigneeOptions,
  buildCreateTaskFormData,
  createTaskMissingItems,
  localDateString,
} from "./createTaskModel.ts";

const staff = [
  { id: 3, fullName: "Ana Pérez", email: "ana@plastifar.com" },
  { id: 8, fullName: "Luis Gómez", email: "luis@plastifar.com" },
];

describe("createTaskMissingItems", () => {
  it("pide título y una fecha que no haya pasado", () => {
    assert.deepEqual(createTaskMissingItems(" ", true).map((item) => item.id), ["task-title", "task-due-date"]);
    assert.deepEqual(createTaskMissingItems("Revisar lote", false), []);
  });
});

describe("responsable", () => {
  it("nombra a quien está asignado o dice que nadie", () => {
    assert.equal(assigneeLabel("", staff), "Sin asignar");
    assert.equal(assigneeLabel("8", staff), "Luis Gómez");
    assert.equal(assigneeLabel("99", staff), "Colaborador");
  });

  it("marca a la persona actual con «(Tú)»", () => {
    const options = assigneeOptions(staff, 3);
    assert.equal(options[0].value, "");
    assert.equal(options[1].label, "Ana Pérez (Tú)");
    assert.equal(options[2].label, "Luis Gómez");
  });
});

describe("localDateString", () => {
  it("usa la fecha local con ceros a la izquierda", () => {
    assert.equal(localDateString(new Date(2026, 0, 5, 23, 30)), "2026-01-05");
  });
});

describe("buildCreateTaskFormData", () => {
  it("omite lo vacío y recorta el texto", () => {
    const data = buildCreateTaskFormData({ title: "  Revisar  ", description: " ", assignedStaffId: "", dueDate: "", evidenceFiles: [] });
    assert.equal(data.get("Title"), "Revisar");
    assert.equal(data.has("Description"), false);
    assert.equal(data.has("AssignedStaffId"), false);
    assert.equal(data.has("DueDate"), false);
  });

  it("la fecha límite vence al final del día local y los archivos van todos", () => {
    const files = [new File(["a"], "a.txt"), new File(["b"], "b.txt")];
    const data = buildCreateTaskFormData({
      title: "Revisar",
      description: "Lote 12",
      assignedStaffId: "8",
      dueDate: "2026-11-20",
      evidenceFiles: files,
    });
    assert.equal(data.get("AssignedStaffId"), "8");
    assert.equal(data.get("DueDate"), new Date(2026, 10, 20, 23, 59, 59).toISOString());
    assert.equal(data.getAll("EvidenceFiles").length, 2);
  });
});
