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
});
