import assert from "node:assert/strict";
import { test } from "node:test";
import type { TaskTemplate } from "../../../types/tasks";
import { applyTemplate, buildNewTaskForm, emptyNewTask, filterTemplates, newTaskMissing } from "./newTaskModel.ts";

const template: TaskTemplate = {
  id: 7,
  title: "Investigación de calidad",
  instructions: "Revisar el lote.",
  departmentId: 3,
  departmentName: "Calidad",
  slaPolicyId: 5,
  slaPolicyName: "Tarea alta",
  priority: "Alta",
  isActive: true,
  updatedAt: "2026-11-27T00:00:00Z",
};

test("la plantilla llena la tarea y conserva el responsable", () => {
  const values = applyTemplate({ ...emptyNewTask(), assignee: "9" }, template);
  assert.equal(values.title, template.title);
  assert.equal(values.slaPolicyId, "5");
  assert.equal(values.assignee, "9");
  assert.deepEqual(newTaskMissing(values, "plantilla", false), []);
});

test("sin plantilla elegida solo se pide la plantilla y el departamento", () => {
  const ids = newTaskMissing(emptyNewTask(), "plantilla", false).map((item) => item.id);
  assert.deepEqual(ids, ["new-task-template", "new-task-department"]);
});

test("el cuerpo cambia según se cree dentro del ticket o desde Tareas", () => {
  const values = applyTemplate(emptyNewTask(), template);
  const inTicket = buildNewTaskForm(values, { inTicket: true, ticketId: 4, files: [] });
  assert.equal(inTicket.get("Description"), "Revisar el lote.");
  assert.equal(inTicket.get("AutoAssign"), "true");
  assert.equal(inTicket.get("TicketId"), null);
  assert.equal(inTicket.get("DepartmentId"), null);
  const general = buildNewTaskForm({ ...values, assignee: "" }, { inTicket: false, ticketId: 4, files: [] });
  assert.equal(general.get("TicketId"), "4");
  assert.equal(general.get("AutoAssign"), null);
});

test("la búsqueda ignora acentos", () => {
  assert.equal(filterTemplates([template], "investigacion").length, 1);
  assert.equal(filterTemplates([template], "almacén").length, 0);
});
