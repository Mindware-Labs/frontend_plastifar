import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isFilteringList,
  pageSelectionState,
  sedeFilterId,
  toggleSelectedId,
  togglePageSelection,
} from "./departmentListModel.ts";

test("sedeFilterId traduce el filtro de sede", () => {
  assert.equal(sedeFilterId("todas"), undefined);
  assert.equal(sedeFilterId("sin-sede"), -1);
  assert.equal(sedeFilterId("7"), 7);
});

test("isFilteringList detecta cualquier filtro activo", () => {
  assert.equal(isFilteringList("", "todos", "todos", "todas"), false);
  assert.equal(isFilteringList("a", "todos", "todos", "todas"), true);
  assert.equal(isFilteringList("", "activos", "todos", "todas"), true);
  assert.equal(isFilteringList("", "todos", "Privado", "todas"), true);
  assert.equal(isFilteringList("", "todos", "todos", "3"), true);
});

test("pageSelectionState distingue ninguna, parte y toda la página", () => {
  assert.equal(pageSelectionState([], new Set([1])), false);
  assert.equal(pageSelectionState([1, 2], new Set()), false);
  assert.equal(pageSelectionState([1, 2], new Set([1])), "mixed");
  assert.equal(pageSelectionState([1, 2], new Set([1, 2, 9])), true);
});

test("togglePageSelection marca o desmarca la página sin tocar el resto", () => {
  assert.deepEqual([...togglePageSelection(new Set([9, 1]), [1, 2])].sort(), [1, 2, 9]);
  assert.deepEqual([...togglePageSelection(new Set([9, 1, 2]), [1, 2])], [9]);
});

test("toggleSelectedId alterna un id", () => {
  assert.deepEqual([...toggleSelectedId(new Set([1]), 2)], [1, 2]);
  assert.deepEqual([...toggleSelectedId(new Set([1, 2]), 1)], [2]);
});
