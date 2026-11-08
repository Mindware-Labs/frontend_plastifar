import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ActionPlanItem, CorrectiveActionSheet, HcaParticipant } from "../../../types/quality";
import {
  buildDefaultValues,
  buildSheetRequest,
  completePlanRows,
  hcaSheetCode,
  newParticipantPayloads,
  participantRowsFromSheet,
  planRowsFromServer,
  planStaffLabels,
  removedParticipantIds,
  resolveSheetRefs,
  sheetRefsProblem,
} from "./hcaFormValues.ts";
import { defaultCreatorParticipant, emptyPlanRow, hcaFormSchema } from "./hcaSchema.ts";
import { hcaModalMaxWidth, stepForField } from "./hcaSteps.ts";

const user = { staffId: 7, firstName: "Ana", lastName: "Pérez" };

describe("defaultCreatorParticipant", () => {
  it("usa la ficha del usuario si la tiene y, si no, su nombre", () => {
    assert.deepEqual(defaultCreatorParticipant(user), { kind: "personal", staffId: "7", name: "" });
    assert.deepEqual(defaultCreatorParticipant({ staffId: 0, firstName: "Luis", lastName: "Gil" }), {
      kind: "manual",
      staffId: "",
      name: "Luis Gil",
    });
    assert.equal(defaultCreatorParticipant(null).kind, "personal");
  });
});

describe("hcaFormSchema", () => {
  const base = buildDefaultValues({ sheet: undefined, defaults: undefined, ticketProductLineId: null, user });
  const valid = { ...base, responsibleStaffId: "3", description: "Saco roto en el lote 44 del cliente" };

  it("acepta filas del plan en blanco", () => {
    assert.equal(hcaFormSchema.safeParse(valid).success, true);
  });

  it("una fila del plan empezada exige descripción, responsable y fecha", () => {
    const result = hcaFormSchema.safeParse({ ...valid, planItems: [{ ...emptyPlanRow(), description: "Revisar" }] });
    const paths = result.error?.issues.map((i) => i.path.join(".")) ?? [];
    assert.deepEqual(paths.sort(), ["planItems.0.description", "planItems.0.dueDate", "planItems.0.responsibleStaffId"]);
  });

  it("exige el responsable de la hoja según el modo", () => {
    const result = hcaFormSchema.safeParse({ ...valid, responsibleMode: "manual", responsibleManualName: "Al" });
    assert.equal(result.error?.issues[0].path.join("."), "responsibleManualName");
  });
});

describe("buildDefaultValues", () => {
  it("en alta hereda cliente, línea y descripción del ticket", () => {
    const values = buildDefaultValues({
      sheet: undefined,
      defaults: { clientId: 4, ticketId: 9, description: "Del ticket" },
      ticketProductLineId: 2,
      user,
    });
    assert.deepEqual([values.clientId, values.productLineId, values.description], ["4", "2", "Del ticket"]);
    assert.equal(values.causes.length, 2);
    assert.equal(values.participants[0].staffId, "7");
  });

  it("en edición toma la hoja y deja un participante vacío hasta cargar", () => {
    const sheet = {
      clientId: 1,
      productLineId: 3,
      productId: null,
      plantId: 5,
      detectedAt: "2026-11-01T10:00:00Z",
      dueDate: "2026-11-30",
      responsibleStaffId: null,
      responsibleManualName: "Jefe externo",
      description: "x",
      immediateAction: null,
      causes: [{ description: "Causa" }],
      comments: null,
    } as unknown as CorrectiveActionSheet;
    const values = buildDefaultValues({ sheet, defaults: undefined, ticketProductLineId: 8, user });
    assert.deepEqual(
      [values.productLineId, values.plantId, values.detectedAt, values.responsibleMode, values.causes.length],
      ["3", "5", "2026-11-01", "manual", 1],
    );
    assert.deepEqual(values.participants, [{ kind: "personal", staffId: "", name: "" }]);
  });
});

describe("filas guardadas", () => {
  const items = [
    { id: 1, description: "A", responsibleStaffId: 3, responsibleManualName: null, responsibleName: "Ana", dueDate: "2026-12-01", evidenceNotes: null },
    { id: 2, description: "B", responsibleStaffId: null, responsibleManualName: "Externo", responsibleName: "Externo", dueDate: "2026-12-02", evidenceNotes: "ok" },
  ] as unknown as ActionPlanItem[];

  it("convierte el plan y rotula solo a quien se eligió del sistema", () => {
    const rows = planRowsFromServer(items);
    assert.deepEqual([rows[0].responsibleMode, rows[1].responsibleMode, rows[1].evidenceNotes], ["sistema", "manual", "ok"]);
    assert.deepEqual(planStaffLabels(items), { 1: "Ana" });
  });

  it("sin participantes guardados propone al usuario actual", () => {
    assert.deepEqual(participantRowsFromSheet([], user), [defaultCreatorParticipant(user)]);
  });
});

describe("resolveSheetRefs y sheetRefsProblem", () => {
  const values = buildDefaultValues({ sheet: undefined, defaults: undefined, ticketProductLineId: null, user });

  it("cae a la primera línea activa del catálogo y a la fecha del hecho", () => {
    const refs = resolveSheetRefs(
      { ...values, clientId: "0", detectedAt: "2026-11-05" },
      { sheet: undefined, defaults: { clientId: 6, ticketId: 1 }, ticketProductLineId: null, productLines: [{ id: 1, isActive: false }, { id: 2, isActive: true }] as never },
    );
    assert.deepEqual(refs, { clientId: "6", productLineId: "2", dueDate: "2026-11-05" });
  });

  it("avisa de cliente, línea o fechas inválidas, en ese orden", () => {
    assert.equal(sheetRefsProblem({ clientId: "", productLineId: "", dueDate: "" }, "2026-01-01")?.action, "hca-cliente");
    assert.equal(sheetRefsProblem({ clientId: "1", productLineId: "", dueDate: "" }, "2026-01-01")?.action, "hca-linea");
    assert.equal(sheetRefsProblem({ clientId: "1", productLineId: "2", dueDate: "2025-12-31" }, "2026-01-01")?.action, "hca-fechas");
    assert.equal(sheetRefsProblem({ clientId: "1", productLineId: "2", dueDate: "2026-01-01" }, "2026-01-01"), null);
  });
});

describe("buildSheetRequest", () => {
  it("omite causas vacías y manda null en los textos opcionales vacíos", () => {
    const values = {
      ...buildDefaultValues({ sheet: undefined, defaults: undefined, ticketProductLineId: null, user }),
      responsibleStaffId: "3",
      description: "  Hecho  ",
      causes: [{ text: " Causa uno larga " }, { text: "" }],
    };
    const request = buildSheetRequest(values, { clientId: "1", productLineId: "2", dueDate: "2026-12-01" }, null);
    assert.deepEqual(request.causes, ["Causa uno larga"]);
    assert.equal(request.description, "Hecho");
    assert.equal(request.immediateAction, null);
    assert.equal(request.responsibleStaffId, 3);
    assert.equal(request.responsibleManualName, null);
  });
});

describe("plan y participantes al guardar", () => {
  it("solo guarda acciones completas", () => {
    const complete = { ...emptyPlanRow(), description: "Capacitar al turno", responsibleStaffId: "2", dueDate: "2026-12-01" };
    const partial = { ...emptyPlanRow(), description: "Corta" };
    assert.deepEqual(completePlanRows([complete, partial, emptyPlanRow()]), [complete]);
  });

  it("borra los participantes guardados que se quitaron y agrega solo los nuevos con datos", () => {
    const original = [{ id: 1 }, { id: 2 }] as HcaParticipant[];
    const rows = [
      { serverId: 1, kind: "personal" as const, staffId: "5", name: "" },
      { kind: "manual" as const, staffId: "", name: "Externo" },
      { kind: "personal" as const, staffId: "", name: "" },
    ];
    assert.deepEqual(removedParticipantIds(original, rows), [2]);
    assert.deepEqual(newParticipantPayloads(rows), [{ staffId: null, name: "Externo" }]);
  });
});

describe("hcaSheetCode", () => {
  it("normaliza el prefijo HCA", () => {
    assert.equal(hcaSheetCode("HCA - 0012"), "HCA-0012");
    assert.equal(hcaSheetCode("0012"), "HCA-0012");
    assert.equal(hcaSheetCode(""), "");
  });
});

describe("hcaSteps", () => {
  it("lleva cada campo a su paso", () => {
    assert.deepEqual(
      ["detectedAt", "causes.1.text", "planItems.0.dueDate", "comments"].map(stepForField),
      [1, 2, 3, 4],
    );
  });

  it("solo el plan de acción usa el ancho amplio", () => {
    assert.match(hcaModalMaxWidth(3), /96vw/);
    assert.equal(hcaModalMaxWidth(1), "max-w-3xl");
    assert.equal(hcaModalMaxWidth(2), "max-w-4xl");
  });
});
