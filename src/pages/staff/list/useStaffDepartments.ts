import { useEffect, useState } from "react";
import { departmentsApi } from "../../../api/departments";
import { buildDepartmentFilterOptions } from "../../../lib/departmentFilterOptions";
import { departmentPath } from "../../../lib/departments";
import type { DepartmentResponse } from "../../../types/api";

/** Departamentos para el filtro, el alta y el nombre de cada fila; si fallan, el filtro queda vacío. */
export function useStaffDepartments() {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);

  useEffect(() => {
    departmentsApi
      .list()
      .then(setDepartments)
      .catch(() => setDepartments([]));
  }, []);

  return {
    departments,
    options: buildDepartmentFilterOptions(departments),
    // El camino completo: el nombre ya no es único y «ALMACEN» a secas no dice de qué sede es.
    nameOf: (id: number) => departmentPath(departments, id) ?? "—",
  };
}
