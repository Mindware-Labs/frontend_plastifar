import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseEventDetails, readableValue } from "./eventDetails.ts";

describe("detalle de una entrada del historial", () => {
  it("separa título, cambios, valores y texto libre", () => {
    const parsed = parseEventDetails(
      "Reclamación actualizada\nLote de producción: «L-1» → «L-2»\nMensaje: «Dijo «ya» y colgó»\nsegunda línea del motivo",
    );
    assert.equal(parsed.title, "Reclamación actualizada");
    assert.deepEqual(parsed.rows, [
      { label: "Lote de producción", before: "L-1", after: "L-2" },
      { label: "Mensaje", after: "Dijo «ya» y colgó" },
    ]);
    assert.deepEqual(parsed.notes, ["segunda línea del motivo"]);
  });

  it("deja intacto un detalle antiguo de una sola línea", () => {
    const parsed = parseEventDetails("Motivo cambiado de 'Faltante' a 'Otros'");
    assert.equal(parsed.title, "Motivo cambiado de 'Faltante' a 'Otros'");
    assert.equal(parsed.rows.length, 0);
    assert.deepEqual(parseEventDetails(null), { title: "", rows: [], notes: [] });
  });

  it("muestra estados, días e instantes en forma legible", () => {
    assert.equal(readableValue("EnEsperaDelCliente"), "En espera del cliente");
    assert.equal(readableValue("2026-10-05"), "05/10/2026");
    assert.doesNotMatch(readableValue("2026-10-05T14:30:00Z"), /T14|Z$/);
    assert.match(parseEventDetails("Estado cambiado de 'Abierto' a 'EnEsperaDelCliente'").title, /En espera del cliente/);
  });
});
