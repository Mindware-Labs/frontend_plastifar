import { useEffect, useMemo, useState } from "react";
import { departmentsApi } from "../../../api/departments";
import { tasksApi, type TaskQuery } from "../../../api/tasks";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { usePagedList } from "../../../hooks/usePagedList";
import { useSort } from "../../../hooks/useSort";
import { departmentPaths } from "../../../lib/departments";
import type { DepartmentResponse } from "../../../types/api";
import type { TaskListResponse } from "../../../types/tasks";
import { DEFAULT_TASK_SORT_VALUE, parseTaskSort, taskCriteria, taskNarrowCount, type TaskChipKey, type TaskFilters, type TaskSortKey } from "./taskListModel";

/** Tareas paginadas con sus filtros, el orden elegido y los departamentos activos para filtrar. */
export function useTaskDirectory() {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [referenceError, setReferenceError] = useState<string | null>(null);
  /** Cada reintento vuelve a pedir los departamentos. */
  const [departmentsAttempt, setDepartmentsAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("todos");
  const [priority, setPriority] = useState("todos");
  const [status, setStatus] = useState("todos");
  const [chip, setChip] = useState<TaskChipKey>("todas");
  const { sort, sortOf, setSort } = useSort<TaskSortKey>("actividad", "desc");
  const [pageSize, setPageSize] = useState(10);
  const debouncedSearch = useDebouncedValue(search).trim();

  useEffect(() => {
    departmentsApi
      .list()
      .then((rows) => setDepartments(rows.filter((row) => row.isActive)))
      .catch(() => setReferenceError("No se pudieron cargar los departamentos: el filtro de área queda vacío."));
  }, [departmentsAttempt]);

  const departmentPathById = useMemo(() => departmentPaths(departments), [departments]);

  const filters: TaskFilters = { search, departmentId, priority, status, chip, pageSize, sort };

  const { data, isStale, error, setPage, refresh } = usePagedList<TaskQuery, TaskListResponse>({
    fetch: tasksApi.list,
    criteria: taskCriteria(filters, debouncedSearch),
    fallbackError: "No se pudieron cargar las tareas",
  });

  const listLoading = data === null || isStale;
  const rows = useMemo(() => (isStale ? [] : (data?.items ?? [])), [data?.items, isStale]);
  const pageIds = useMemo(() => rows.map((r) => r.id), [rows]);
  const narrowCount = taskNarrowCount(filters);
  const sortValue = `${sort.key}:${sort.dir}`;

  /** Quita los filtros de la barra; el chip de la cabecera se conserva. */
  const clearNarrowFilters = () => {
    setDepartmentId("todos");
    setPriority("todos");
    setStatus("todos");
    setPage(1);
  };

  return {
    filters,
    departments,
    departmentPathById,
    referenceError,
    retryDepartments: () => {
      setReferenceError(null);
      setDepartmentsAttempt((n) => n + 1);
    },
    setSearch,
    setDepartmentId,
    setPriority,
    setStatus,
    setPageSize,
    sortOf,
    sortValue,
    changeSort: (value: string) => {
      const next = parseTaskSort(value);
      if (next) setSort(next);
    },
    data,
    error,
    setPage,
    refresh,
    listLoading,
    rows,
    pageIds,
    counts: data?.counts,
    narrowCount,
    /** Filtros del panel del teléfono activos: los de la barra y un orden distinto del inicial. */
    sheetActiveCount: narrowCount + (sortValue !== DEFAULT_TASK_SORT_VALUE ? 1 : 0),
    clearSheetFilters: () => {
      clearNarrowFilters();
      setSort({ key: "actividad", dir: "desc" });
    },
    unfiltered: chip === "todas" && narrowCount === 0 && !debouncedSearch,
    selectChip: (next: TaskChipKey) => {
      setChip(next);
      setPage(1);
    },
    clearToolbarFilters: () => {
      setSearch("");
      clearNarrowFilters();
    },
    clearFilters: () => {
      setSearch("");
      setChip("todas");
      clearNarrowFilters();
    },
  };
}

export type TaskDirectory = ReturnType<typeof useTaskDirectory>;
