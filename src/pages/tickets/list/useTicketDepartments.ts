import { useEffect, useMemo, useState } from "react";
import { departmentsApi } from "../../../api/departments";
import { usePermissions } from "../../../hooks/usePermissions";
import { buildDepartmentFilterOptions } from "../../../lib/departmentFilterOptions";
import { departmentPaths } from "../../../lib/departments";
import type { DepartmentResponse } from "../../../types/api";

/** Departamentos para el filtro (solo los que puede leer) y la ruta jerárquica de cada uno para las tarjetas. */
export function useTicketDepartments() {
  const { can, isAdmin } = usePermissions();
  const canReadAllDepartments = isAdmin || can("tickets.read_all");
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);

  useEffect(() => {
    departmentsApi.list().then(setDepartments).catch(() => setDepartments([]));
  }, []);

  const options = useMemo(
    () =>
      buildDepartmentFilterOptions(
        canReadAllDepartments ? departments : departments.filter((department) => can("tickets.read", department.id)),
      ),
    [can, canReadAllDepartments, departments],
  );

  // Rotula cada departamento con su ruta jerárquica para distinguir nombres repetidos y cae al nombre si falta el id.
  const pathById = departmentPaths(departments);

  return { options, pathById };
}
