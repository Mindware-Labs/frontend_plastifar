import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Client } from "../../../types/clients";
import {
  clientFormDefaults,
  clientFormMissingItems,
  clientFormSchema,
  similarQueryKey,
  similarSignalsLabel,
  toSaveClientRequest,
} from "./clientFormModel.ts";

describe("clientFormDefaults", () => {
  it("un cliente nuevo es detallista y activo", () => {
    const defaults = clientFormDefaults();
    assert.equal(defaults.type, "Detallista");
    assert.equal(defaults.isActive, true);
    assert.equal(defaults.salesRepStaffId, "");
  });

  it("en edición conserva el vendedor como texto", () => {
    const defaults = clientFormDefaults({ name: "Plásticos SA", salesRepStaffId: 12, isActive: false } as unknown as Client);
    assert.equal(defaults.salesRepStaffId, "12");
    assert.equal(defaults.isActive, false);
  });
});

describe("clientFormMissingItems", () => {
  it("pide nombre de al menos dos letras y tipo", () => {
    assert.deepEqual(clientFormMissingItems("A", "").map((i) => i.id), ["name", "type"]);
    assert.deepEqual(clientFormMissingItems("Ana", "Mayorista"), []);
  });
});

describe("similarQueryKey", () => {
  it("no consulta con datos demasiado cortos", () => {
    assert.equal(similarQueryKey("Pla", "1234", "ana", "809"), null);
  });

  it("consulta con un nombre largo, un RNC, un correo o un teléfono completo", () => {
    assert.deepEqual(JSON.parse(similarQueryKey(" Plást ", "", "", "") ?? ""), ["Plást", "", "", ""]);
    assert.notEqual(similarQueryKey("", "101-23456-7", "", ""), null);
    assert.notEqual(similarQueryKey("", "", "a@b", ""), null);
    assert.notEqual(similarQueryKey("", "", "", "809-555-0123"), null);
  });

  it("nombra las coincidencias", () => {
    assert.equal(similarSignalsLabel(["TaxId", "Email"]), "mismo RNC, mismo correo");
  });
});

describe("toSaveClientRequest", () => {
  it("manda null lo vacío y número el vendedor", () => {
    const values = clientFormSchema.parse({ ...clientFormDefaults(), name: " Plásticos SA ", salesRepStaffId: "4", notes: "  " });
    const request = toSaveClientRequest(values);
    assert.equal(request.code, undefined);
    assert.equal(request.name, "Plásticos SA");
    assert.equal(request.salesRepStaffId, 4);
    assert.equal(request.taxId, null);
    assert.equal(request.notes, null);
  });

  it("al editar conserva el código", () => {
    const values = clientFormSchema.parse({ ...clientFormDefaults(), name: "Plásticos SA" });
    assert.equal(toSaveClientRequest(values, { code: "C-0042" } as Client).code, "C-0042");
  });
});
