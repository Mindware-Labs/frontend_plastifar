import assert from "node:assert/strict";
import { test } from "node:test";
import { destinationAfterLogin, loginState, markSignedOut } from "./postLogin.ts";

test("vuelve a la pantalla pedida, con su consulta", () => {
  const state = loginState("/tickets/4?tab=tareas&tarea=3");
  assert.equal(destinationAfterLogin(state), "/tickets/4?tab=tareas&tarea=3");
});

test("sin destino o con uno externo va al inicio", () => {
  for (const state of [null, undefined, {}, { from: "https://otro.test" }, { from: "//otro.test" }, { from: "/\\otro.test" }]) {
    assert.equal(destinationAfterLogin(state), "/");
  }
});

test("tras cerrar sesión no recuerda la pantalla", () => {
  markSignedOut(true);
  assert.equal(loginState("/tickets/4"), undefined);
  markSignedOut(false);
  assert.deepEqual(loginState("/tickets/4"), { from: "/tickets/4" });
});
