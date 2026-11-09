import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildPermissionMap,
  diffGrants,
  filterPermissionGroups,
  grantModuleGrants,
  revokeModuleGrants,
  togglePermissionGrants,
} from "./permissionModel.ts";

const perm = (key: string, requires?: string) =>
  ({ key, label: key.toUpperCase(), hint: `hint ${key}`, requires }) as never;

const groups = [
  { module: "A", permissions: [perm("a.read"), perm("a.write", "a.read")] },
  { module: "B", permissions: [perm("b.read", "a.read")] },
] as never[];

const flat = groups.flatMap((g: never) =>
  (g as { module: string; permissions: never[] }).permissions.map((permission) => ({
    module: (g as { module: string }).module,
    permission,
  })),
);
const map = buildPermissionMap(flat);

describe("dependencias", () => {
  it("al conceder suma la lectura previa", () => {
    assert.deepEqual(togglePermissionGrants([], "a.write" as never, map, flat), ["a.write", "a.read"]);
  });

  it("al revocar retira a los dependientes de otros módulos", () => {
    const current = ["a.read", "a.write", "b.read"] as never[];
    assert.deepEqual(togglePermissionGrants(current, "a.read" as never, map, flat), []);
  });

  it("revocar un módulo quita también lo ajeno que depende de él", () => {
    const current = ["a.read", "b.read"] as never[];
    assert.deepEqual(revokeModuleGrants(current, groups[0], flat), []);
  });

  it("conceder un módulo no duplica claves", () => {
    assert.deepEqual(grantModuleGrants(["a.read"] as never[], groups[0]), ["a.read", "a.write"]);
  });
});

describe("cambios y filtros", () => {
  it("cuenta añadidos y retirados", () => {
    assert.deepEqual(diffGrants(["a"] as never[], ["b"] as never[]), { added: ["b"], removed: ["a"], total: 2 });
  });

  it("filtra por módulo y por texto en etiqueta, clave o pista", () => {
    assert.equal(filterPermissionGroups(groups, "todos", "").length, 2);
    assert.equal(filterPermissionGroups(groups, "B", "").length, 1);
    assert.equal(filterPermissionGroups(groups, "todos", " HINT B.").length, 1);
    assert.equal(filterPermissionGroups(groups, "todos", "zzz").length, 0);
  });
});
