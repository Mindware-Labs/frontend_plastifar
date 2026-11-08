import { useEffect, useEffectEvent, useMemo, useState } from "react";
import type { UseFormSetValue } from "react-hook-form";
import { departmentsApi } from "../../../api/departments";
import { staffApi } from "../../../api/staff";
import type { SelectOption } from "../../../components/ui/Select";
import { usePermissions } from "../../../hooks/usePermissions";
import { getDepartmentIcon } from "../../../lib/departmentFilterOptions";
import { buildDepartmentTree } from "../../../lib/departments";
import type { DepartmentResponse } from "../../../types/api";
import type { TaskDetail } from "../../../types/tasks";
import type { TaskFormValues } from "../taskSchema";

interface UseTaskDepartmentsOptions {
  task?: TaskDetail;
  isEdit: boolean;
  setValue: UseFormSetValue<TaskFormValues>;
  onLoadError: (message: string) => void;
}

/**
 * Departamentos donde puede crear tareas. Al crear, si solo hay uno se elige solo, y al asignar
 * a alguien se propone su departamento principal, mientras no se haya elegido a mano.
 */
export function useTaskDepartments({ task, isEdit, setValue, onLoadError }: UseTaskDepartmentsOptions) {
  const { can, isAdmin } = usePermissions();
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [departmentTouched, setDepartmentTouched] = useState(isEdit);

  const writable = useMemo(
    () => departments.filter((department) => isAdmin || can("tasks.create", department.id)),
    [departments, isAdmin, can],
  );

  const reportLoadError = useEffectEvent(onLoadError);
  useEffect(() => {
    let cancelled = false;
    departmentsApi
      .list()
      .then((rows) => {
        if (cancelled) return;
        setDepartments(rows.filter((row) => row.isActive));
      })
      .catch(() => {
        if (!cancelled) reportLoadError("No se pudieron cargar los departamentos.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (isEdit || departmentTouched || writable.length !== 1) return;
    setValue("departmentId", String(writable[0].id));
  }, [departmentTouched, isEdit, setValue, writable]);

  // Si el departamento de la tarea ya no es elegible, se conserva como opción para no perderlo.
  const options: SelectOption[] = useMemo(() => {
    const list: SelectOption[] = buildDepartmentTree(writable).map((d) => ({
      value: String(d.id),
      label: d.path,
      hint: d.sedeName ?? undefined,
      icon: getDepartmentIcon(d.name),
    }));
    if (task && !list.some((option) => option.value === String(task.departmentId))) {
      list.unshift({
        value: String(task.departmentId),
        label: task.departmentName,
        icon: getDepartmentIcon(task.departmentName),
      });
    }
    return list;
  }, [writable, task]);

  async function suggestDepartment(staffId: string) {
    if (staffId === "" || departmentTouched) return;
    try {
      const person = await staffApi.getById(Number(staffId));
      const allowed = writable.some((department) => department.id === person.primaryDepartmentId);
      if (allowed) setValue("departmentId", String(person.primaryDepartmentId), { shouldValidate: true });
    } catch {
      // La sugerencia es una ayuda: si la ficha no carga, el departamento se elige a mano.
    }
  }

  return { options, suggestDepartment, markDepartmentTouched: () => setDepartmentTouched(true) };
}
