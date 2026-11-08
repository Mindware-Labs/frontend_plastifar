import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PermissionGroup, StaffDetail } from "../../../types/permissions";
import { buildPermissionMatrix, denialReasonFor, filterPermissions, overrideFor } from "./effectivePermissionsModel.ts";

const permission = (key: string, label: string, reserved = false) => ({ key, label, hint: `Permite ${label.toLowerCase()}`, reserved });

const catalog = [
  { module: "Tickets", permissions: [permission("tickets.view", "Ver tickets"), permission("tickets.edit", "Editar tickets")] },
  { module: "Clientes", permissions: [permission("clients.view", "Ver clientes"), permission("system.root", "Raíz", true)] },
] as unknown as PermissionGroup[];

const staff = (overrides: Partial<StaffDetail> = {}) =>
  ({
    isActive: true,
    accesses: [{ departmentId: 1 }],
    effectivePermissions: [{ permission: { key: "tickets.view" }, scope: "departamentos", departments: ["Ventas"] }],
    grantedPermissions: [],
    revokedPermissions: [],
    ...overrides,
  }) as unknown as StaffDetail;

describe("buildPermissionMatrix", () => {
  it("cruza el catálogo con lo efectivo y ordena los módulos", () => {
    const matrix = buildPermissionMatrix(staff(), catalog);
    assert.deepEqual(matrix.modules, ["Clientes", "Tickets"]);
    assert.equal(matrix.totalCount, 4);
    assert.equal(matrix.allowedCount, 1);
    assert.equal(matrix.deniedCount, 3);
    assert.deepEqual(matrix.items[0].departments, ["Ventas"]);
  });

  it("una concesión individual alcanza a todos los departamentos y una revocación manda sobre el rol", () => {
    const matrix = buildPermissionMatrix(staff({ grantedPermissions: ["tickets.edit"], revokedPermissions: ["tickets.view"] }), catalog);
    const [view, edit] = matrix.items;
    assert.equal(view.isAllowed, false);
    assert.equal(view.denialReason, "Revocado individualmente para este usuario");
    assert.equal(edit.isAllowed, true);
    assert.equal(edit.scope, "todos");
    assert.equal(matrix.hasRevocations, true);
  });

  it("sin catálogo usa el predeterminado", () => {
    assert.ok(buildPermissionMatrix(staff(), []).totalCount > 0);
  });
});

describe("denialReasonFor", () => {
  it("explica la causa más directa primero", () => {
    assert.equal(denialReasonFor(false, staff({ isActive: false }), { reserved: true }), "Colaborador desactivado");
    assert.equal(denialReasonFor(false, staff({ accesses: [] }), { reserved: false }), "Sin departamentos ni roles asignados");
    assert.equal(denialReasonFor(false, staff(), { reserved: true }), "Función del sistema reservada");
    assert.equal(denialReasonFor(false, staff(), { reserved: false }), "Ningún rol asignado otorga este permiso");
  });
});

describe("filterPermissions", () => {
  const { items } = buildPermissionMatrix(staff(), catalog);

  it("filtra por estado, módulo y texto, incluido el departamento", () => {
    assert.equal(filterPermissions(items, { status: "permitidos", module: "todos", search: "" }).length, 1);
    assert.equal(filterPermissions(items, { status: "noPermitidos", module: "Clientes", search: "" }).length, 2);
    assert.deepEqual(filterPermissions(items, { status: "todos", module: "todos", search: " ventas " }).map((i) => i.key), ["tickets.view"]);
  });
});

describe("overrideFor", () => {
  it("restablece excepciones y si no, quita o concede", () => {
    assert.equal(overrideFor({ isCustomGranted: true, isCustomRevoked: false, isAllowed: true }), "reset");
    assert.equal(overrideFor({ isCustomGranted: false, isCustomRevoked: true, isAllowed: false }), "reset");
    assert.equal(overrideFor({ isCustomGranted: false, isCustomRevoked: false, isAllowed: true }), "revoke");
    assert.equal(overrideFor({ isCustomGranted: false, isCustomRevoked: false, isAllowed: false }), "grant");
  });
});
