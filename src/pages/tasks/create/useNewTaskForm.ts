import { useEffect, useState } from "react";
import { departmentsApi } from "../../../api/departments";
import { taskTemplatesApi } from "../../../api/tasks";
import { usePermissions } from "../../../hooks/usePermissions";
import { departmentPaths } from "../../../lib/departments";
import type { DepartmentResponse } from "../../../types/api";
import type { TaskTemplate } from "../../../types/tasks";
import { applyTemplate, emptyNewTask, type NewTaskMode, type NewTaskValues } from "./newTaskModel";

/** Valores del alta, las plantillas activas y los departamentos donde crear. */
export function useNewTaskForm(inTicket: boolean) {
  const { can, isAdmin } = usePermissions();
  const [mode, setModeState] = useState<NewTaskMode>("plantilla");
  const [values, setValues] = useState<NewTaskValues>(emptyNewTask);
  const [templates, setTemplates] = useState<TaskTemplate[] | null>(null);
  const [rows, setRows] = useState<DepartmentResponse[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    taskTemplatesApi
      .list()
      .then((rows) => active && setTemplates(rows))
      .catch(() => {
        if (!active) return;
        setTemplates([]);
        setError("No se pudieron cargar las plantillas.");
      });
    departmentsApi
      .list()
      .then((found) => active && setRows(found.filter((row) => row.isActive)))
      .catch(() => active && setError("No se pudieron cargar los departamentos."));
    return () => {
      active = false;
    };
  }, []);

  // Fuera de un ticket solo se ofrecen los departamentos donde puede crear.
  const paths = departmentPaths(rows);
  const departments = rows
    .filter((row) => inTicket || isAdmin || can("tasks.create", row.id))
    .map((row) => ({ value: String(row.id), label: paths.get(row.id) ?? row.name }));

  return {
    mode,
    /** Pasar a «desde cero» suelta la plantilla y conserva lo escrito. */
    setMode: (next: NewTaskMode) => {
      setModeState(next);
      if (next === "cero") setValues((current) => ({ ...current, templateId: null }));
    },
    values,
    patch: (change: Partial<NewTaskValues>) => setValues((current) => ({ ...current, ...change })),
    pickTemplate: (template: TaskTemplate) => setValues((current) => applyTemplate(current, template)),
    templates,
    departments,
    error,
    setError,
  };
}
