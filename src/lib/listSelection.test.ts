import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pageSelectionState, togglePageIds, toggleSelectedId } from "./listSelection.ts";

describe("listSelection", () => {
  it("resume la página como nada, parte o toda", () => {
    assert.equal(pageSelectionState([], [1]), false);
    assert.equal(pageSelectionState([1, 2], [2]), "mixed");
    assert.equal(pageSelectionState([1, 2], [1, 2]), true);
  });

  it("alterna un id", () => {
    assert.deepEqual(toggleSelectedId([1, 2], 2), [1]);
    assert.deepEqual(toggleSelectedId([1], 2), [1, 2]);
  });

  it("marca la página sin duplicar y la desmarca sin tocar lo demás", () => {
    assert.deepEqual(togglePageIds([1, 9], [1, 2], false), [1, 9, 2]);
    assert.deepEqual(togglePageIds([1, 2, 9], [1, 2], true), [9]);
  });
});
