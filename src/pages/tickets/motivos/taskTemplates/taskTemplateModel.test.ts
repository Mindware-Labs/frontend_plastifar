import { describe, expect, it } from "vitest";
import { emptyTaskTemplateDraft, taskTemplateMissingItems } from "./taskTemplateModel";

describe("taskTemplateMissingItems", () => {
  it("requires title", () => {
    const missing = taskTemplateMissingItems(emptyTaskTemplateDraft());
    expect(missing.some((m) => m.id === "template-title")).toBe(true);
  });

  it("rejects invalid due qty", () => {
    const missing = taskTemplateMissingItems({
      ...emptyTaskTemplateDraft(),
      title: "Revisión",
      dueQty: "0",
    });
    expect(missing.some((m) => m.id === "template-due")).toBe(true);
  });

  it("blocks an assignee without access to the topic department", () => {
    const draft = { ...emptyTaskTemplateDraft(), title: "Revisión", assigneeMode: "SpecificStaff" as const, assignedStaffId: "7" };
    const conflict = "Ana no tiene acceso al departamento Ventas.";
    const missing = taskTemplateMissingItems(draft, conflict);
    expect(missing.find((m) => m.id === "template-assignee")?.label).toBe(conflict);
    expect(taskTemplateMissingItems(draft, null).some((m) => m.id === "template-assignee")).toBe(false);
  });
});
