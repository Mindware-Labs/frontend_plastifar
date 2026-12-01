import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ActionPlanItem, CorrectiveActionSheet, HcaParticipant } from "../../../types/quality";
import {
  buildDefaultValues,
  buildSheetRequest,
  changedParticipants,
  completePlanRows,
  hcaSheetCode,
  newParticipantPayloads,
  participantRowsFromSheet,
  planRowsFromServer,
  planStaffLabels,
  removedParticipantIds,
  resolveSheetRefs,
  restoreDraftValues,
  sheetRefsProblem,
  withoutPendingFiles,
} from "./hcaFormValues.ts";
import { evidenceFileProblem } from "../../../lib/hcaEvidence.ts";
import { takenParticipantReason } from "./hcaParticipants.ts";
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

  it("una acción con archivos exige qué, quién y cuándo, y el borrador no los guarda", () => {
    const values = buildDefaultValues({ sheet: undefined, defaults: undefined, ticketProductLineId: null, user });
    const withFile = {
      ...values,
      responsibleStaffId: "3",
      description: "Saco roto en el lote 44 del cliente",
      planItems: [{ ...emptyPlanRow(), evidenceFiles: [new File(["x"], "foto.jpg")] }],
    };
    assert.equal(hcaFormSchema.safeParse(withFile).success, false);
    assert.deepEqual(withoutPendingFiles(withFile).planItems[0].evidenceFiles, []);
    const old = { ...values, planItems: [{ description: "x" }] } as unknown as typeof values;
    assert.deepEqual(restoreDraftValues(old).planItems[0].evidence, []);
  });

  it("admite videos grandes y rechaza fotos pesadas o tipos ajenos", () => {
    const mb = 1024 * 1024;
    assert.equal(evidenceFileProblem([{ name: "falla.MP4", size: 90 * mb }]), null);
    assert.match(evidenceFileProblem([{ name: "falla.mp4", size: 101 * mb }]) ?? "", /100 MB/);
    assert.match(evidenceFileProblem([{ name: "foto.jpg", size: 11 * mb }]) ?? "", /10 MB/);
    assert.match(evidenceFileProblem([{ name: "virus.exe", size: 1 }]) ?? "", /no se admite/);
  });

  it("no admite repetir participantes y marca los ya elegidos en la lista", () => {
    const values = buildDefaultValues({ sheet: undefined, defaults: undefined, ticketProductLineId: null, user });
    const base = { ...values, responsibleStaffId: "3", description: "Saco roto en el lote 44 del cliente" };
    const person = { kind: "personal" as const, staffId: "7", name: "" };
    const external = { kind: "manual" as const, staffId: "", name: "Externo" };
    const result = hcaFormSchema.safeParse({
      ...base,
      participants: [person, external, { ...person }, { ...external, name: "externo" }],
    });
    assert.deepEqual(result.error?.issues.map((i) => i.path.join(".")), ["participants.2.staffId", "participants.3.name"]);

    const rows = [person, { ...person, staffId: "9" }];
    assert.equal(takenParticipantReason(rows, 1, "7"), "Ya seleccionado");
    assert.equal(takenParticipantReason(rows, 0, "7"), undefined);
    assert.equal(takenParticipantReason(rows, 1, "8"), undefined);
  });

  it("sin participantes guardados propone al usuario actual", () => {
    assert.deepEqual(participantRowsFromSheet([], user), [defaultCreatorParticipant(user)]);
  });

  it("carga todos los participantes guardados, sin tope", () => {
    const saved = [1, 2, 3, 4, 5].map((id) => ({ id, staffId: null, name: `Persona ${id}` })) as unknown as HcaParticipant[];
    const rows = participantRowsFromSheet(saved, user);
    assert.deepEqual(rows.map((row) => row.serverId), [1, 2, 3, 4, 5]);
    const values = buildDefaultValues({ sheet: undefined, defaults: undefined, ticketProductLineId: null, user });
    const result = hcaFormSchema.safeParse({ ...values, responsibleStaffId: "3", description: "Saco roto en el lote 44 del cliente", participants: rows });
    assert.equal(result.success, true);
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

describe("changedParticipants", () => {
  const original = [
    { id: 1, staffId: 5, name: "Ana Pérez" },
    { id: 2, staffId: null, name: "Externo" },
  ] as HcaParticipant[];
  const rows = participantRowsFromSheet(original, user);

  it("ignora los renglones sin cambios", () => {
    assert.deepEqual(changedParticipants(original, rows), []);
  });

  it("detecta el cambio de persona y primero libera el lugar que otro va a ocupar", () => {
    const changes = changedParticipants(original, [
      { ...rows[0], kind: "manual", staffId: "", name: "externo" },
      { ...rows[1], name: "Otro externo" },
    ]);
    assert.deepEqual(changes, [
      { id: 2, data: { staffId: null, name: "Otro externo" } },
      { id: 1, data: { staffId: null, name: "externo" } },
    ]);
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
