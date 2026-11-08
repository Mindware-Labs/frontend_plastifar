import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { EmailThreadMessageResponse } from "../../../types/api";
import {
  cleanSnippet,
  getThreadMessageBadge,
  needsFullBody,
  openMessageContent,
  threadHistoryView,
  threadRowPeople,
  ticketsNote,
} from "./emailThread.ts";
import { attachmentBatchError, composerSubject, MAX_TOTAL_BYTES, replyMissingItems, sendReceiptCopy } from "./replyComposerRules.ts";

const message = (partial: Partial<EmailThreadMessageResponse>) =>
  ({
    id: 1,
    direction: "Inbound",
    fromEmail: "cliente@x.do",
    fromName: null,
    toEmails: [],
    bodyHtml: null,
    bodyText: "",
    authorName: "",
    attachments: [],
    ...partial,
  }) as EmailThreadMessageResponse;

describe("emailThread", () => {
  it("anota el origen en tickets según la dirección", () => {
    assert.equal(ticketsNote({ direction: "Inbound", origin: "Bandeja" }), null);
    assert.match(ticketsNote({ direction: "Outbound", origin: "Tickets" }) ?? "", /se envió desde el módulo/);
    assert.match(ticketsNote({ direction: "Inbound", origin: "Tickets" }) ?? "", /El cliente responde/);
  });

  it("distingue recibido, respuesta y envío", () => {
    assert.equal(getThreadMessageBadge({ direction: "Inbound" }).type, "inbound");
    assert.equal(getThreadMessageBadge({ direction: "Outbound", subject: " RE: pedido" }).type, "reply");
    assert.equal(getThreadMessageBadge({ direction: "Outbound", subject: "Cotización" }).label, "Enviado");
  });

  it("toma la primera línea propia, sin citas ni cabeceras", () => {
    const text = "\n> Hola\nEl lun, Ana escribió:\nDe: Ana\n  Gracias   por el   envío  \nOtra línea";
    assert.equal(cleanSnippet(text, "Asunto"), "Gracias por el envío");
    assert.equal(cleanSnippet("> solo cita", "Asunto"), "Asunto");
    assert.equal(cleanSnippet(null, null), "");
  });

  it("en lo nuestro muestra el destinatario y quién lo escribió si es otra persona", () => {
    const sent = message({ direction: "Outbound", toEmails: ["a@x.do", "b@x.do"], authorName: "Luis" });
    assert.deepEqual(threadRowPeople(sent), { contactName: "a@x.do, b@x.do", authorNote: "Luis" });
    assert.deepEqual(threadRowPeople(message({ fromName: "Cliente SA" })), { contactName: "Cliente SA", authorNote: null });
  });

  it("pliega el historial largo a los dos más recientes", () => {
    const view = threadHistoryView([1, 2, 3, 4, 5], false);
    assert.deepEqual([view.collapsible, view.hiddenCount, view.visible], [true, 3, [4, 5]]);
    assert.deepEqual(threadHistoryView([1, 2, 3, 4, 5], true).visible, [1, 2, 3, 4, 5]);
    assert.equal(threadHistoryView([1, 2, 3], false).collapsible, false);
  });

  it("pide el cuerpo solo si hay HTML o texto recortado y aún no vino", () => {
    assert.equal(needsFullBody({ bodyHtml: null, hasHtml: true }), true);
    assert.equal(needsFullBody({ bodyHtml: "<p>x</p>", hasHtml: true }), false);
    assert.equal(needsFullBody({ bodyHtml: null, hasHtml: false, textTruncated: false }), false);
  });

  it("mezcla lo que trae el hilo con el cuerpo pedido", () => {
    const truncated = message({ bodyText: "extracto", textTruncated: true });
    assert.equal(openMessageContent(truncated, undefined).loading, true);
    assert.equal(openMessageContent(truncated, "error").failed, true);
    const full = openMessageContent(truncated, { id: 1, bodyHtml: null, bodyText: "completo", attachments: [] } as never);
    assert.deepEqual([full.loading, full.failed, full.text], [false, false, "completo"]);
  });
});

describe("replyComposerRules", () => {
  it("limita a 5 archivos y 10 MB en total", () => {
    const small = { size: 1 };
    assert.match(attachmentBatchError([small, small, small], [small, small, small]) ?? "", /más de 5/);
    assert.match(attachmentBatchError([], [{ size: MAX_TOTAL_BYTES + 1 }]) ?? "", /10 MB/);
    assert.equal(attachmentBatchError([small], [small]), null);
  });

  it("al responder exige el mensaje; al reenviar, el destinatario", () => {
    const reply = replyMissingItems({ mode: "reply", forwardTo: "", cc: "", bcc: "", text: "  " });
    assert.deepEqual(reply.map((i) => i.id), ["body"]);
    const forward = replyMissingItems({ mode: "forward", forwardTo: "", cc: "", bcc: "", text: "" });
    assert.deepEqual(forward.map((i) => i.id), ["to"]);
  });

  it("valida las copias aunque sean opcionales", () => {
    const items = replyMissingItems({ mode: "reply", forwardTo: "", cc: "no-es-correo", bcc: "", text: "Hola" });
    assert.deepEqual(items.map((i) => i.id), ["cc"]);
  });

  it("antepone Re o Fwd al asunto", () => {
    assert.equal(composerSubject("Pedido", "reply"), "Re: Pedido");
    assert.equal(composerSubject("Pedido", "forward"), "Fwd: Pedido");
    assert.equal(composerSubject("", "reply"), undefined);
  });

  it("en cola avisa que se reintentará en vez de dar el envío por hecho", () => {
    assert.equal(sendReceiptCopy(true, "reply", "x").title, "Guardado en la cola de salida");
    assert.deepEqual(sendReceiptCopy(false, "forward", "a@x.do"), { title: "Correo reenviado correctamente", detail: "a@x.do" });
  });
});
