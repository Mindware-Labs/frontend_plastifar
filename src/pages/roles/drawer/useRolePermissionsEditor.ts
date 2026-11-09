import { useMemo, useState } from "react";
import { ApiError } from "../../../api/client";
import { rolesApi } from "../../../api/roles";
import { flattenPermissions } from "../../../lib/permissionCatalog";
import type { RoleResponse } from "../../../types/api";
import type {
  PermissionGroup,
  PermissionKey,
  PermissionMatrixResponse,
} from "../../../types/permissions";
import {
  buildModuleTabs,
  buildPermissionMap,
  coveragePercentOf,
  diffGrants,
  filterPermissionGroups,
  grantModuleGrants,
  revokeModuleGrants,
  togglePermissionGrants,
} from "./permissionModel";

interface UseRolePermissionsEditorOptions {
  role: RoleResponse;
  matrix: PermissionMatrixResponse | null;
  onClose: () => void;
  onSaved: (updatedRole: RoleResponse) => void;
}

/** Estado y acciones de edición de los permisos de un rol. */
export function useRolePermissionsEditor({
  role,
  matrix,
  onClose,
  onSaved,
}: UseRolePermissionsEditorOptions) {
  const isSystem = role.isSystem;

  const initialGrants = useMemo<PermissionKey[]>(
    () => (role.permissions ?? []) as PermissionKey[],
    [role.permissions],
  );

  const [grants, setGrants] = useState<PermissionKey[]>(initialGrants);
  const [search, setSearch] = useState("");
  const [selectedModule, setSelectedModule] = useState<string>("todos");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const flatCatalog = useMemo(() => {
    return matrix ? flattenPermissions(matrix.groups) : [];
  }, [matrix]);

  const permissionMap = useMemo(() => buildPermissionMap(flatCatalog), [flatCatalog]);

  const totalCatalogCount = flatCatalog.length;
  const grantedCount = isSystem
    ? totalCatalogCount
    : grants.filter((k) => permissionMap.has(k)).length;
  const coveragePercent = coveragePercentOf(grantedCount, totalCatalogCount);

  const dirtyChanges = useMemo(() => {
    if (isSystem) return { added: [], removed: [], total: 0 };
    return diffGrants(initialGrants, grants);
  }, [isSystem, initialGrants, grants]);

  const hasChanges = dirtyChanges.total > 0;

  function togglePermission(key: PermissionKey) {
    if (isSystem) return;
    setGrants((current) => togglePermissionGrants(current, key, permissionMap, flatCatalog));
  }

  function grantModule(module: PermissionGroup) {
    if (isSystem) return;
    setGrants((current) => grantModuleGrants(current, module));
  }

  function revokeModule(module: PermissionGroup) {
    if (isSystem) return;
    setGrants((current) => revokeModuleGrants(current, module, flatCatalog));
  }

  function grantAll() {
    if (isSystem) return;
    setGrants(flatCatalog.map((item) => item.permission.key));
  }

  function revokeAll() {
    if (isSystem) return;
    setGrants([]);
  }

  async function handleSave() {
    if (isSystem || !hasChanges) return;
    setIsSaving(true);
    setSaveError(null);

    try {
      await rolesApi.update(role.id, {
        name: role.name,
        permissions: grants,
        isActive: role.isActive,
      });

      const updated: RoleResponse = {
        ...role,
        permissions: grants,
      };

      onSaved(updated);
      onClose();
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "No se pudieron guardar los permisos del rol.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  const filteredGroups = useMemo(() => {
    if (!matrix) return [];
    return filterPermissionGroups(matrix.groups, selectedModule, search);
  }, [matrix, selectedModule, search]);

  const moduleTabs = useMemo(() => buildModuleTabs(matrix ? matrix.groups : null), [matrix]);

  function handleCloseRequest() {
    if (hasChanges) {
      setConfirmDiscard(true);
    } else {
      onClose();
    }
  }

  return {
    isSystem,
    grants,
    search,
    setSearch,
    selectedModule,
    setSelectedModule,
    isSaving,
    saveError,
    confirmDiscard,
    setConfirmDiscard,
    permissionMap,
    totalCatalogCount,
    grantedCount,
    coveragePercent,
    dirtyChanges,
    hasChanges,
    togglePermission,
    grantModule,
    revokeModule,
    grantAll,
    revokeAll,
    handleSave,
    filteredGroups,
    moduleTabs,
    handleCloseRequest,
  };
}
