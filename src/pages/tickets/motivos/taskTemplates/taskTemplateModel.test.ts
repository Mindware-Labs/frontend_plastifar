import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emptyTaskTemplateDraft, taskTemplateMissingItems } from "./taskTemplateModel.ts";

describe("taskTemplateMissingItems", () => {
  it("requires title", () => {
    const missing = taskTemplateMissingItems(emptyTaskTemplateDraft());
    assert.equal(missing.some((m) => m.id === "template-title"), true);
  });

  it("rejects invalid due qty", () => {
    const missing = taskTemplateMissingItems({
      ...emptyTaskTemplateDraft(),
      title: "Revisión",
      dueQty: "0",
    });
    assert.equal(missing.some((m) => m.id === "template-due"), true);
  });

  it("blocks an assignee without access to the topic department", () => {
    const draft = { ...emptyTaskTemplateDraft(), title: "Revisión", assigneeMode: "SpecificStaff" as const, assignedStaffId: "7" };
    const conflict = "Ana no tiene acceso al departamento Ventas.";
    const missing = taskTemplateMissingItems(draft, conflict);
    assert.equal(missing.find((m) => m.id === "template-assignee")?.label, conflict);
    assert.equal(taskTemplateMissingItems(draft, null).some((m) => m.id === "template-assignee"), false);
  });
});
