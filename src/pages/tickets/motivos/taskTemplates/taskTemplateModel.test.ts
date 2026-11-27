import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { draftToSaveInput, emptyTaskTemplateDraft, taskTemplateMissingItems } from "./taskTemplateModel.ts";

describe("taskTemplateMissingItems", () => {
  it("requires a catalog template", () => {
    const missing = taskTemplateMissingItems(emptyTaskTemplateDraft());
    assert.equal(missing.some((m) => m.id === "link-template"), true);
  });

  it("requires the person only for a specific assignee", () => {
    const draft = { ...emptyTaskTemplateDraft(), taskTemplateId: "3" };
    assert.equal(taskTemplateMissingItems(draft).length, 0);
    assert.equal(taskTemplateMissingItems({ ...draft, assigneeMode: "SpecificStaff" }).length, 1);
  });
});

describe("draftToSaveInput", () => {
  it("drops the person when the mode is not specific", () => {
    const draft = { ...emptyTaskTemplateDraft(), taskTemplateId: "3", assignedStaffId: "7", assigneeMode: "AutoQueue" as const };
    assert.deepEqual(draftToSaveInput(draft, 1), {
      taskTemplateId: 3,
      assigneeMode: "AutoQueue",
      assignedStaffId: null,
      sortOrder: 1,
    });
  });
});
