import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { newEmailCelebration, newEmailMissingItems } from "./newEmailRules.ts";

const complete = { to: "ana@plastifar.com", cc: "", bcc: "", subject: "Cotización", text: "Hola" };

describe("newEmailMissingItems", () => {
  it("un correo completo está listo", () => {
    assert.deepEqual(newEmailMissingItems(complete), []);
  });

  it("vacío pide destinatario, asunto y cuerpo, en ese orden", () => {
    const ids = newEmailMissingItems({ to: "", cc: "", bcc: "", subject: " ", text: "\n" }).map((item) => item.id);
    assert.deepEqual(ids, ["to", "subject", "body"]);
  });

  it("las copias solo cuentan si tienen algo mal escrito", () => {
    assert.deepEqual(newEmailMissingItems({ ...complete, cc: "no-es-correo" }).map((item) => item.id), ["cc"]);
    assert.deepEqual(newEmailMissingItems({ ...complete, bcc: "x@" }).map((item) => item.id), ["bcc"]);
  });
});

describe("newEmailCelebration", () => {
  it("usa el destinatario y omite asunto y adjuntos vacíos", () => {
    const payload = newEmailCelebration(" ana@plastifar.com ", "  ", 0);
    assert.equal(payload.detail, "ana@plastifar.com");
    assert.equal(payload.subject, undefined);
    assert.equal(payload.attachmentsCount, undefined);
    assert.equal(payload.kind, "compose");
  });

  it("sin destinatario usa un texto genérico", () => {
    assert.equal(newEmailCelebration("", "Hola", 2).detail, "Tu mensaje ya salió hacia el destinatario.");
    assert.equal(newEmailCelebration("", "Hola", 2).attachmentsCount, 2);
  });
});
