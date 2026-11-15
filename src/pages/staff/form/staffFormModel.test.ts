import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { RoleResponse, StaffResponse } from "../../../types/api";
import {
  conflictField,
  needsSalesRepClient,
  roleOptions,
  staffFormDefaults,
  staffFormMissingItems,
  staffFormSchema,
  staffPayload,
} from "./staffFormModel.ts";

const staff = {
  id: 4,
  firstName: "Ana",
  lastName: "Pérez",
  email: "ana@plastifar.com",
  primaryDepartmentId: 2,
  primaryRoleId: null,
  isAdmin: false,
  isActive: true,
  isSalesRep: true,
  legacyUsername: null,
} as unknown as StaffResponse;

const role = (id: number, name: string, isActive: boolean): RoleResponse => ({ id, name, permissions: [], isSystem: false, isActive });

describe("staffFormDefaults", () => {
  it("en alta empieza activo y sin perfiles", () => {
    const defaults = staffFormDefaults();
    assert.equal(defaults.isActive, true);
    assert.equal(defaults.isSalesRep, false);
    assert.equal(defaults.primaryDepartmentId, "");
  });

  it("en edición sin rol principal lo deja vacío", () => {
    const defaults = staffFormDefaults(staff);
    assert.equal(defaults.primaryDepartmentId, "2");
    assert.equal(defaults.primaryRoleId, "");
  });
});

describe("staffFormMissingItems", () => {
  it("revisa cada campo obligatorio en orden", () => {
    const ids = staffFormMissingItems({ firstName: "A", lastName: "", email: "ana@x", primaryDepartmentId: "", primaryRoleId: "" }).map((i) => i.id);
    assert.deepEqual(ids, ["firstName", "lastName", "email", "primaryDepartmentId", "primaryRoleId"]);
  });

  it("un formulario completo no pide nada", () => {
    assert.deepEqual(
      staffFormMissingItems({ firstName: "Ana", lastName: "Pérez", email: "ana@plastifar.com", primaryDepartmentId: "2", primaryRoleId: "5" }),
      [],
    );
  });
});

describe("reglas de guardado", () => {
  it("el conflicto de correo apunta al campo", () => {
    assert.equal(conflictField("Ya existe un staff con ese correo: ana@plastifar.com"), "email");
    assert.equal(conflictField("Ese correo no está disponible: usa otro"), "email");
    assert.equal(conflictField("Otro problema"), null);
  });

  it("solo pide cliente al convertirse en vendedor", () => {
    assert.equal(needsSalesRepClient({ isSalesRep: true }), true);
    assert.equal(needsSalesRepClient({ isSalesRep: true }, staff), false);
    assert.equal(needsSalesRepClient({ isSalesRep: true }, { ...staff, isSalesRep: false }), true);
    assert.equal(needsSalesRepClient({ isSalesRep: false }), false);
  });

  it("ofrece roles activos y conserva el asignado aunque esté inactivo", () => {
    const options = roleOptions([role(1, "Ventas", true), role(2, "Viejo", false), role(3, "Retirado", false)], "2");
    assert.deepEqual(options, [
      { value: "1", label: "Ventas" },
      { value: "2", label: "Viejo (inactivo)" },
    ]);
  });

  it("convierte los selectores a números y el cliente ausente a null", () => {
    const values = staffFormSchema.parse({ ...staffFormDefaults(staff), primaryRoleId: "5", firstName: "  Ana " });
    const payload = staffPayload(values);
    assert.equal(payload.firstName, "Ana");
    assert.equal(payload.primaryRoleId, 5);
    assert.equal(payload.assignClientId, null);
    assert.equal(staffPayload(values, 9).assignClientId, 9);
  });
});
