import type { Permission, PermissionGroup, PermissionKey } from "../../../types/permissions";

export type CatalogItem = { module: string; permission: Permission };

export type PermissionMap = Map<PermissionKey, CatalogItem>;

export interface ModuleTab {
  id: string;
  module: string;
  label: string;
}

export function buildPermissionMap(flatCatalog: CatalogItem[]): PermissionMap {
  const map: PermissionMap = new Map();
  for (const item of flatCatalog) {
    map.set(item.permission.key, item);
  }
  return map;
}

export function coveragePercentOf(grantedCount: number, totalCatalogCount: number) {
  return totalCatalogCount > 0 ? Math.round((grantedCount / totalCatalogCount) * 100) : 0;
}

export function diffGrants(initialGrants: PermissionKey[], grants: PermissionKey[]) {
  const initialSet = new Set(initialGrants);
  const currentSet = new Set(grants);

  const added = grants.filter((k) => !initialSet.has(k));
  const removed = initialGrants.filter((k) => !currentSet.has(k));
  return { added, removed, total: added.length + removed.length };
}

/** Alterna un permiso: al conceder suma su lectura previa; al revocar retira a sus dependientes. */
export function togglePermissionGrants(
  current: PermissionKey[],
  key: PermissionKey,
  permissionMap: PermissionMap,
  flatCatalog: CatalogItem[],
): PermissionKey[] {
  const granting = !current.includes(key);
  const perm = permissionMap.get(key)?.permission;

  let next = granting ? [...current, key] : current.filter((k) => k !== key);

  if (granting && perm?.requires && !next.includes(perm.requires)) {
    next.push(perm.requires);
  }

  if (!granting) {
    const dependents = flatCatalog
      .filter((item) => item.permission.requires === key)
      .map((item) => item.permission.key);
    next = next.filter((k) => !dependents.includes(k));
  }

  return next;
}

export function grantModuleGrants(current: PermissionKey[], module: PermissionGroup): PermissionKey[] {
  const next = new Set(current);
  for (const p of module.permissions) {
    next.add(p.key);
    if (p.requires) next.add(p.requires);
  }
  return Array.from(next);
}

/** Revoca el módulo y, de otros módulos, lo que dependa de alguno de sus permisos. */
export function revokeModuleGrants(
  current: PermissionKey[],
  module: PermissionGroup,
  flatCatalog: CatalogItem[],
): PermissionKey[] {
  const moduleKeys = new Set(module.permissions.map((p) => p.key));
  const dependentKeys = new Set(
    flatCatalog
      .filter((item) => item.permission.requires && moduleKeys.has(item.permission.requires))
      .map((item) => item.permission.key),
  );
  return current.filter((k) => !moduleKeys.has(k) && !dependentKeys.has(k));
}

export function filterPermissionGroups(
  groups: PermissionGroup[],
  selectedModule: string,
  search: string,
): PermissionGroup[] {
  const query = search.trim().toLowerCase();

  return groups
    .filter((group) => selectedModule === "todos" || group.module === selectedModule)
    .map((group) => {
      const matchingPermissions = group.permissions.filter((p) => {
        if (!query) return true;
        return (
          p.label.toLowerCase().includes(query) ||
          p.key.toLowerCase().includes(query) ||
          p.hint.toLowerCase().includes(query)
        );
      });

      return {
        ...group,
        permissions: matchingPermissions,
      };
    })
    .filter((group) => group.permissions.length > 0);
}

export function buildModuleTabs(groups: PermissionGroup[] | null): ModuleTab[] {
  const todos = { id: "todos", module: "todos", label: "Todos" };
  if (!groups) return [todos];
  return [todos, ...groups.map((g) => ({ id: g.module, module: g.module, label: g.module }))];
}
