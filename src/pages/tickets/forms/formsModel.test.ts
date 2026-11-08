import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formDetailPath, formPrintPath, pickerKeyFromOpenFormParam } from "./formRoutes.ts";
import { buildFormScope, summaryKpiGridClass } from "./formScope.ts";
import { existingFormEditor, newFormEditor, type RegisteredFormItem } from "./formTypes.ts";
import { sortOfficialForms } from "./officialFormsCatalog.ts";
import { zeroStateVisibility } from "./zeroState.ts";

const base = { key: "k", code: "X", title: "T", badgeText: "B" };
const discrepancyForm = { ...base, type: "discrepancia", data: { discrepancy: { id: 9 } } } as unknown as RegisteredFormItem;
const claimForm = { ...base, type: "reclamacion", data: { id: 3 } } as unknown as RegisteredFormItem;

describe("rutas de formularios", () => {
  it("imprime cada formato en su módulo", () => {
    assert.equal(formPrintPath(claimForm), "/reclamaciones/3/imprimir");
    assert.equal(formPrintPath(discrepancyForm), "/discrepancias/9/imprimir");
  });

  it("solo retiros y discrepancias tienen ficha propia", () => {
    assert.equal(formDetailPath(discrepancyForm), "/discrepancias/9");
    assert.equal(formDetailPath(claimForm), null);
  });

  it("acepta claves del selector y alias en minúsculas en ?openForm=", () => {
    assert.equal(pickerKeyFromOpenFormParam("Reclamacion"), "Reclamacion");
    assert.equal(pickerKeyFromOpenFormParam("retiro-mercancia"), "RetiroMercancia");
    assert.equal(pickerKeyFromOpenFormParam("DiscrepanciaCarga"), "DiscrepanciaCarga");
    assert.equal(pickerKeyFromOpenFormParam("HCA"), "Hca");
    assert.equal(pickerKeyFromOpenFormParam("1"), null);
  });
});

describe("buildFormScope", () => {
  const ticket = { number: "PLT-0001", subject: "Saco roto" };

  it("en ticket usa número y asunto del ticket y no pasa props de tarea", () => {
    const scope = buildFormScope({ kind: "ticket", ticket, taskNumber: "TAR-9" });
    assert.equal(scope.code, "PLT-0001");
    assert.equal(scope.referenceLabel, "PLT-0001 · Saco roto");
    assert.deepEqual(scope.hostTaskProps, {});
  });

  it("en tarea usa el código y el título de la tarea", () => {
    const scope = buildFormScope({ kind: "task", ticket, taskNumber: " TAR-9 ", taskTitle: "Revisar lote", standaloneTaskId: 5 });
    assert.equal(scope.code, "TAR-9");
    assert.equal(scope.label, "tarea");
    assert.equal(scope.subject, "Revisar lote");
    assert.deepEqual(scope.hostTaskProps, { hostTaskId: 5, hostTaskStatus: undefined });
  });

  it("sin número de tarea muestra un guion", () => {
    assert.equal(buildFormScope({ kind: "task", ticket }).code, "—");
  });

  it("la fila de cifras crece a 5 columnas en tareas", () => {
    assert.match(summaryKpiGridClass("task"), /lg:grid-cols-5/);
    assert.match(summaryKpiGridClass("ticket"), /sm:grid-cols-4/);
  });
});

describe("editores", () => {
  const context = { clientId: null, ticketId: 4, subject: "Asunto" };

  it("una HCA nueva lleva cliente 0 si el ticket no tiene", () => {
    assert.deepEqual(newFormEditor("hca", context), {
      type: "hca",
      defaults: { clientId: 0, ticketId: 4, description: "Asunto" },
    });
    assert.deepEqual(newFormEditor("retiro", context), { type: "retiro" });
  });

  it("editar una discrepancia abre su registro interno", () => {
    assert.deepEqual(existingFormEditor(discrepancyForm), { type: "discrepancia", discrepancy: { id: 9 } });
  });
});

describe("sortOfficialForms", () => {
  it("pone primero el sugerido sin alterar el resto", () => {
    assert.deepEqual(
      sortOfficialForms("Hca").map((f) => f.key),
      ["Hca", "Reclamacion", "RetiroMercancia", "DiscrepanciaCarga"],
    );
    assert.equal(sortOfficialForms(null)[0].key, "Reclamacion");
  });
});

describe("zeroStateVisibility", () => {
  const input = { hasRegisteredForms: false, draftsCount: 2, landingDismissed: false, landingExiting: false };

  it("con borradores muestra la portada y oculta la grilla", () => {
    assert.deepEqual(zeroStateVisibility(input), { landing: true, grid: false });
  });

  it("mientras la portada sale no muestra la grilla todavía", () => {
    assert.deepEqual(zeroStateVisibility({ ...input, landingDismissed: true, landingExiting: true }), { landing: true, grid: false });
  });

  it("descartada la portada queda la grilla", () => {
    assert.deepEqual(zeroStateVisibility({ ...input, landingDismissed: true }), { landing: false, grid: true });
  });

  it("con formularios registrados no muestra ninguna", () => {
    assert.deepEqual(zeroStateVisibility({ ...input, hasRegisteredForms: true }), { landing: false, grid: false });
  });
});
