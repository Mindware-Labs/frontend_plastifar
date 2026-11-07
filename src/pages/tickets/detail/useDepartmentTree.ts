import { useCallback, useEffect, useState } from "react";
import { departmentsApi } from "../../../api/departments";
import type { DepartmentResponse } from "../../../types/api";

/** Árbol entero de departamentos, para rotular con el camino jerárquico; el catálogo trae solo id y nombre. */
export function useDepartmentTree() {
  const [tree, setTree] = useState<DepartmentResponse[] | undefined>(undefined);

  const reload = useCallback(() => {
    departmentsApi
      .list({ includeInactive: true })
      .then(setTree)
      .catch(() => setTree(undefined));
  }, []);

  useEffect(reload, [reload]);

  return { tree, reload };
}
