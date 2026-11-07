import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { splitTextQuote } from "./emailQuotes.ts";

describe("splitTextQuote", () => {
  it("separa la respuesta de la atribución en una línea", () => {
    const { body, quoted } = splitTextQuote(
      "Gracias, ya lo recibí.\n\nEl 3 nov 2026, a las 10:00, Ana Pérez escribió:\n> ¿Llegó el pedido?",
    );
    assert.equal(body, "Gracias, ya lo recibí.");
    assert.ok(quoted?.startsWith("El 3 nov 2026"));
  });

  it("reconoce la atribución de Gmail partida en dos líneas", () => {
    const { body, quoted } = splitTextQuote(
      "Perfecto.\n\nOn Mon, Nov 3, 2026 at 10:00 AM Ana Pérez <ana@plastifar.com>\nwrote:\n> Hola",
    );
    assert.equal(body, "Perfecto.");
    assert.ok(quoted?.startsWith("On Mon"));
  });

  it("corta en el encabezado de Outlook", () => {
    const { body, quoted } = splitTextQuote(
      "Adjunto la factura.\n\nDe: Soporte Plastifar <soporte@plastifar.com>\nEnviado: lunes, 3 de noviembre\nAsunto: Pedido",
    );
    assert.equal(body, "Adjunto la factura.");
    assert.ok(quoted?.startsWith("De: Soporte"));
  });

  it("no pliega cuando todo el mensaje es la cita", () => {
    const text = "> línea citada\n> otra";
    assert.deepEqual(splitTextQuote(text), { body: text, quoted: null });
  });

  it("deja intacto un mensaje sin cita", () => {
    const text = "El pedido llegó completo.\nGracias por todo.";
    assert.deepEqual(splitTextQuote(text), { body: text, quoted: null });
  });

  it("no confunde una línea que empieza por «De:» sin encabezado detrás", () => {
    const text = "Revisé el lote.\nDe: almacén central sale mañana.";
    assert.deepEqual(splitTextQuote(text), { body: text, quoted: null });
  });
});
