import { useEffect, useState } from "react";
import { fetchAllPages } from "../../../api/paging";
import { rolesApi } from "../../../api/roles";
import type { RoleResponse } from "../../../types/api";

/** Catálogo de roles para el selector; si falla queda vacío. */
export function useStaffRoles() {
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(true);

  useEffect(() => {
    let mounted = true;
    fetchAllPages((page, pageSize) => rolesApi.list({ page, pageSize }))
      .then((items) => {
        if (mounted) setRoles(items);
      })
      .catch(() => {
        if (mounted) setRoles([]);
      })
      .finally(() => {
        if (mounted) setLoadingRoles(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return { roles, loadingRoles };
}
