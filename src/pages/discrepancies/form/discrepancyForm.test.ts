import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { DiscrepancyLine, LoadDiscrepancy } from "../../../types/discrepancies";
import { buildDefaultLines, buildSaveRequest } from "./discrepancyFormValues.ts";
import { composeNote, parseNote } from "./discrepancyNote.ts";
import { discrepancyFormSchema, emptyLine } from "./discrepancySchema.ts";
import {
  allNegativeChecks,
  applyCheckChoice,
  emptyChecks,
  hasPositiveFinding,
  toSecurityCheckPayload,
  unansweredFindingItems,
} from "./securityChecklist.ts";
import { deriveTicketNumber, parseTicketLabel, scopeDisplayCode, shortTicketLabel } from "./ticketLabel.ts";

const defaults = { clientId: "5", claimRef: "PLT-0007" };

describe("discrepancyNote", () => {
  it("separa la fecha guardada como prefijo", () => {
    assert.deepEqual(parseNote("[Fecha: 2026-11-02]\nFaltó un pallet"), { date: "2026-11-02", note: "Faltó un pallet" });
    assert.deepEqual(parseNote("Fecha: 2026-10-01 revisar"), { date: "2026-10-01", note: "revisar" });
  });

  it("sin prefijo conserva el texto y usa hoy", () => {
    const parsed = parseNote("Solo texto");
    assert.equal(parsed.note, "Solo texto");
    assert.match(parsed.date, /^\d{4}-\d{2}-\d{2}$/);
  });

  it("compone la nota con la fecha y omite el salto si no hay texto", () => {
    assert.equal(composeNote("2026-11-02", "  ok "), "[Fecha: 2026-11-02]\nok");
    assert.equal(composeNote("2026-11-02", ""), "[Fecha: 2026-11-02]");
    assert.equal(composeNote("", " solo "), "solo");
  });
});

describe("securityChecklist", () => {
  it("un hallazgo en 1-8 habilita el 9 y quitarlo lo limpia", () => {
    let checks = applyCheckChoice(emptyChecks(), 3, "Positivo");
    assert.equal(hasPositiveFinding(checks), true);
    checks = applyCheckChoice(checks, 9, "Positivo");
    assert.equal(checks[9], "Positivo");
    checks = applyCheckChoice(checks, 3, "Positivo");
    assert.equal(checks[3], "");
    assert.equal(checks[9], "");
  });

  it("el punto 9 no cuenta como hallazgo", () => {
    assert.equal(hasPositiveFinding({ ...emptyChecks(), 9: "Positivo" }), false);
  });

  it("lista los puntos 1-8 sin evaluar", () => {
    assert.deepEqual(unansweredFindingItems({ ...allNegativeChecks(), 4: "" }), [4]);
    assert.deepEqual(unansweredFindingItems(allNegativeChecks()), []);
  });

  it("envía los sin evaluar como null", () => {
    const payload = toSecurityCheckPayload(allNegativeChecks());
    assert.equal(payload.length, 9);
    assert.deepEqual(payload[8], { itemNumber: 9, result: null });
    assert.deepEqual(payload[0], { itemNumber: 1, result: "Negativo" });
  });
});

describe("discrepancyFormSchema", () => {
  const valid = {
    ticketId: "1",
    note: "",
    lines: [{ ...emptyLine(), productId: "3", invoiceRef: "F-1", quantity: "2", dispatcherStaffId: "9", dispatcherName: "Ana Pérez" }],
  };

  it("acepta una línea completa", () => {
    assert.equal(discrepancyFormSchema.safeParse(valid).success, true);
  });

  it("exige cantidad entera mayor a 0", () => {
    const result = discrepancyFormSchema.safeParse({ ...valid, lines: [{ ...valid.lines[0], quantity: "1.5" }] });
    assert.equal(result.success, false);
  });

  it("en modo sistema exige el despachador elegido del buscador", () => {
    const result = discrepancyFormSchema.safeParse({ ...valid, lines: [{ ...valid.lines[0], dispatcherStaffId: "" }] });
    assert.equal(result.success, false);
    assert.equal(result.error?.issues[0].message, "Selecciona el despachador del sistema");
  });

  it("solo admite # N/C en líneas aptas", () => {
    const result = discrepancyFormSchema.safeParse({
      ...valid,
      lines: [{ ...valid.lines[0], creditNoteNumber: "NC-1", qualifies: "no" }],
    });
    assert.equal(result.error?.issues[0].path.join("."), "lines.0.creditNoteNumber");
  });
});

describe("buildDefaultLines", () => {
  const savedLine = {
    productId: 3,
    invoiceRef: "F-9",
    claimRef: null,
    clientId: 0,
    surplusQuantity: 4,
    shortageQuantity: 0,
    qualifiesForCreditNote: false,
    creditNoteNumber: null,
    dispatcherStaffId: null,
    dispatcherName: "Juan",
    supervisorStaffId: 2,
    supervisorName: "Eva",
  } as unknown as DiscrepancyLine;

  it("en edición convierte las líneas guardadas", () => {
    const [line] = buildDefaultLines({
      discrepancy: { lines: [savedLine] } as LoadDiscrepancy,
      initialLines: undefined,
      ticketProducts: undefined,
      defaults,
    });
    assert.equal(line.discrepancyType, "sobrante");
    assert.equal(line.quantity, "4");
    assert.equal(line.claimRef, "PLT-0007");
    assert.equal(line.clientId, "5");
    assert.equal(line.qualifies, "no");
    assert.equal(line.dispatcherMode, "manual");
    assert.equal(line.supervisorMode, "sistema");
  });

  it("al migrar usa la cantidad faltante y hereda cliente y reclamo", () => {
    const [line] = buildDefaultLines({
      discrepancy: undefined,
      initialLines: [{ productId: "8", shortageQuantity: "3" }],
      ticketProducts: undefined,
      defaults,
    });
    assert.deepEqual([line.productId, line.discrepancyType, line.quantity, line.clientId], ["8", "faltante", "3", "5"]);
  });

  it("en alta propone una línea por producto del ticket", () => {
    const lines = buildDefaultLines({
      discrepancy: undefined,
      initialLines: undefined,
      ticketProducts: [{ productId: 1 }, { productId: 2 }] as never,
      defaults,
    });
    assert.deepEqual(lines.map((l) => l.productId), ["1", "2"]);
  });

  it("en edición sin líneas no toma los productos del ticket", () => {
    const lines = buildDefaultLines({
      discrepancy: { lines: [] } as unknown as LoadDiscrepancy,
      initialLines: undefined,
      ticketProducts: [{ productId: 1 }] as never,
      defaults,
    });
    assert.equal(lines[0].productId, "");
  });
});

describe("buildSaveRequest", () => {
  it("manda solo la cantidad del tipo y el personal elegido del buscador", () => {
    const line = {
      ...emptyLine("", ""),
      productId: "3",
      invoiceRef: " F-1 ",
      discrepancyType: "sobrante" as const,
      quantity: "6",
      dispatcherMode: "manual" as const,
      dispatcherStaffId: "9",
      dispatcherName: " Ana ",
    };
    const request = buildSaveRequest({ ticketId: "1", note: "x", lines: [line] }, allNegativeChecks(), "2026-11-01");
    const [sent] = request.lines ?? [];
    assert.equal(request.note, "[Fecha: 2026-11-01]\nx");
    assert.deepEqual(
      [sent.invoiceRef, sent.surplusQuantity, sent.shortageQuantity, sent.clientId, sent.claimRef, sent.dispatcherStaffId, sent.dispatcherName],
      ["F-1", 6, 0, null, null, null, "Ana"],
    );
  });

  it("manda el id de las líneas guardadas y null en las nuevas", () => {
    const base = { ...emptyLine("", ""), productId: "3", invoiceRef: "F-1", quantity: "2", dispatcherName: "Ana" };
    const request = buildSaveRequest(
      { ticketId: "1", note: "", lines: [{ ...base, serverId: 41 }, base] },
      allNegativeChecks(),
      "2026-11-01",
    );
    assert.deepEqual(
      (request.lines ?? []).map((l) => l.id),
      [41, null],
    );
  });
});

describe("ticketLabel", () => {
  it("en tareas toma el código del rótulo fijo", () => {
    assert.equal(scopeDisplayCode("task", "TAR-0012 · Revisar lote"), "TAR-0012");
    assert.equal(scopeDisplayCode("ticket", "PLT-1 · x"), null);
  });

  it("deriva el número del caso por prioridad", () => {
    assert.equal(deriveTicketNumber(null, undefined, "PLT-0003 · Saco"), "PLT-0003");
    assert.equal(deriveTicketNumber("TAR-1", "PLT-2", "PLT-3 · x"), "TAR-1");
  });

  it("separa código y asunto", () => {
    assert.deepEqual(parseTicketLabel("PLT-0003 · Saco roto", ""), { code: "PLT-0003", subject: "Saco roto" });
    assert.deepEqual(parseTicketLabel(undefined, "PLT-9"), { code: "PLT-9", subject: null });
    assert.equal(shortTicketLabel(undefined, "TAR-1 · x"), "TAR-1");
  });
});
