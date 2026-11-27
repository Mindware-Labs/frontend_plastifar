import assert from "node:assert/strict";
import { test } from "node:test";
import { continueList, toggleList } from "./textList.ts";

test("pone y quita una lista en las líneas seleccionadas", () => {
  const listed = toggleList("uno\ndos", 0, 7, "number");
  assert.equal(listed.text, "1. uno\n2. dos");
  assert.equal(toggleList(listed.text, listed.start, listed.end, "number").text, "uno\ndos");
});

test("cambia de un tipo de lista a otro sin duplicar marcas", () => {
  assert.equal(toggleList("• uno", 3, 3, "check").text, "☐ uno");
});

test("Enter continúa la lista y numera la siguiente", () => {
  assert.equal(continueList("• uno", 5)?.text, "• uno\n• ");
  assert.equal(continueList("2. dos", 6)?.text, "2. dos\n3. ");
});

test("Enter sobre una marca vacía termina la lista y fuera de lista no hace nada", () => {
  assert.equal(continueList("• uno\n• ", 8)?.text, "• uno\n");
  assert.equal(continueList("texto", 5), null);
});
