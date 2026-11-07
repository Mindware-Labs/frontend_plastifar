import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildStatusUpdateFormData,
  getConfirmError,
  getReasonMissing,
  getStep1Missing,
  getUpdateStatusCopy,
  getVerdictMissing,
} from "./updateStatusFlow.ts";

describe("getUpdateStatusCopy", () => {
  it("el paso 1 es igual para todas las categorías", () => {
    const copy = getUpdateStatusCopy("veredicto", 1, false);
    assert.equal(copy.title, "Actualizar ticket");
    assert.equal(copy.eyebrowStep, "Paso 1 de 3");
    assert.equal(getUpdateStatusCopy("pausar", 1, false).eyebrowStep, "Paso 1 de 2");
  });

  it("nombra cada paso del cierre con veredicto", () => {
    assert.equal(getUpdateStatusCopy("veredicto", 2, false).title, "Completar ticket");
    assert.equal(getUpdateStatusCopy("veredicto", 3, false).title, "Resolución y evidencias");
  });

  it("tras guardar no hay eyebrow ni descripción", () => {
    const copy = getUpdateStatusCopy("cancelar", 2, true);
    assert.deepEqual(copy, { eyebrowStep: undefined, title: "¡Operación exitosa!", description: undefined });
  });

  it("sin categoría conocida pide confirmar", () => {
    assert.equal(getUpdateStatusCopy(undefined, 2, false).title, "Confirmar acción");
  });
});

describe("validaciones por paso", () => {
  it("bloquea solucionar o cancelar con tareas abiertas", () => {
    assert.equal(getStep1Missing("Solucionado", 2).length, 1);
    assert.equal(getStep1Missing("Cancelado", 1)[0].label, "Hay 1 tarea abierta: complétalas o elimínalas antes de cerrar el ticket");
    assert.equal(getStep1Missing("En espera del cliente", 3).length, 0);
  });

  it("exige elegir una opción", () => {
    assert.equal(getStep1Missing("", 0)[0].short, "una opción");
  });

  it("exige el veredicto", () => {
    assert.equal(getVerdictMissing("").length, 1);
    assert.equal(getVerdictMissing("7").length, 0);
  });

  it("el motivo solo se pide en pausar, cancelar y reabrir", () => {
    assert.equal(getReasonMissing("veredicto", "").length, 0);
    assert.equal(getReasonMissing("pausar", "  ")[0].label, "Falta el motivo de la pausa");
    assert.equal(getReasonMissing("otro", "")[0].short, "el comentario");
    assert.equal(getReasonMissing("cancelar", "duplicado").length, 0);
  });
});

describe("getConfirmError", () => {
  it("pide el motivo según la categoría", () => {
    assert.equal(getConfirmError("cancelar", "", ""), "Motivo de cancelación requerido");
    assert.equal(getConfirmError("pausar", "", " "), "Motivo de pausa requerido");
    assert.equal(getConfirmError("otro", "", ""), "Comentario de reapertura requerido");
  });

  it("en veredicto revisa primero el veredicto y luego el comentario", () => {
    assert.equal(getConfirmError("veredicto", "", ""), "Selecciona un veredicto");
    assert.equal(getConfirmError("veredicto", "3", ""), "Comentario de cierre requerido");
    assert.equal(getConfirmError("veredicto", "3", "listo"), null);
  });

  it("sin categoría no bloquea", () => {
    assert.equal(getConfirmError(undefined, "", ""), null);
  });
});

describe("buildStatusUpdateFormData", () => {
  const file = new File(["x"], "evidencia.pdf");

  it("en veredicto envía veredicto, aviso y adjuntos", () => {
    const data = buildStatusUpdateFormData({
      targetStatus: "Solucionado",
      category: "veredicto",
      verdictId: "4",
      comment: "  resuelto ",
      notifyClient: true,
      attachments: [file],
    });
    assert.equal(data.get("Status"), "Solucionado");
    assert.equal(data.get("Reason"), "resuelto");
    assert.equal(data.get("VerdictId"), "4");
    assert.equal(data.get("NotifyClient"), "true");
    assert.equal(data.getAll("Attachments").length, 1);
  });

  it("en pausa no envía aviso, veredicto ni adjuntos", () => {
    const data = buildStatusUpdateFormData({
      targetStatus: "En espera del cliente",
      category: "pausar",
      verdictId: "4",
      comment: "esperando datos",
      notifyClient: true,
      attachments: [file],
    });
    assert.equal(data.has("NotifyClient"), false);
    assert.equal(data.has("VerdictId"), false);
    assert.equal(data.has("Attachments"), false);
  });

  it("omite Reason si el comentario está vacío", () => {
    const data = buildStatusUpdateFormData({
      targetStatus: "Cancelado",
      category: "cancelar",
      verdictId: "",
      comment: "   ",
      notifyClient: false,
      attachments: [],
    });
    assert.equal(data.has("Reason"), false);
    assert.equal(data.get("NotifyClient"), "false");
  });
});
