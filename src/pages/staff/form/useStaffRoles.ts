import { useEffect, useState } from "react";
import { rolesApi } from "../../../api/roles";
import type { RoleResponse } from "../../../types/api";

/** Catálogo de roles para el selector; si falla queda vacío. */
export function useStaffRoles() {
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(true);

  useEffect(() => {
    let mounted = true;
    rolesApi
      .list({ page: 1, pageSize: 100 })
      .then((res) => {
        if (mounted) setRoles(res.items);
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
