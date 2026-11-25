import { useEffect, useMemo, useState } from "react";
import { departmentsApi } from "../../../api/departments";
import { ticketTopicsApi, type TicketTopicQuery } from "../../../api/ticketTopics";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useLoadErrorReceipt } from "../../../hooks/useNoticeReceipts";
import { usePagedList } from "../../../hooks/usePagedList";
import type { DepartmentResponse, TicketTopicListResponse } from "../../../types/api";
import type { CatalogStatusFilter } from "../catalog/catalogModel";
import { motivoCriteria, type MotivoFilters } from "./motivoListModel";

/** Catálogo de motivos paginado con sus filtros y los departamentos para filtrar y editar. */
export function useMotivoCatalog() {
  const [departments, setDepartments] = useState<DepartmentResponse[]>([]);
  const [departmentId, setDepartmentId] = useState<number | "todos">("todos");
  const [priority, setPriority] = useState<string>("todas");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CatalogStatusFilter>("todos");
  const [pageSize, setPageSize] = useState(10);
  const debouncedSearch = useDebouncedValue(search, 300).trim();

  const filters: MotivoFilters = { search, status, departmentId, priority, pageSize };

  const { data, isStale, error, setPage, refresh } = usePagedList<TicketTopicQuery, TicketTopicListResponse>({
    fetch: ticketTopicsApi.list,
    criteria: motivoCriteria(filters, debouncedSearch),
    fallbackError: "No se pudieron cargar los motivos",
  });

  useLoadErrorReceipt(error, "motivos-list", refresh);

  useEffect(() => {
    departmentsApi.list().then(setDepartments).catch(() => setDepartments([]));
  }, []);

  const listLoading = data === null || isStale;
  const rows = useMemo(() => (isStale ? [] : (data?.items ?? [])), [data?.items, isStale]);
  const pageIds = useMemo(() => rows.map((row) => row.id), [rows]);

  /** Criterios del panel de teléfono: la búsqueda tiene su barra y el estado sus etiquetas. */
  const sheetActiveCount = (departmentId !== "todos" ? 1 : 0) + (priority !== "todas" ? 1 : 0);
  const clearSheetFilters = () => {
    setDepartmentId("todos");
    setPriority("todas");
  };

  /** Limpia la barra; el estado elegido en la cabecera se conserva. */
  const clearToolbarFilters = () => {
    setSearch("");
    setDepartmentId("todos");
    setPriority("todas");
  };

  return {
    filters,
    debouncedSearch,
    departments,
    setSearch,
    setDepartmentId,
    setPriority,
    setPageSize,
    data,
    error,
    setPage,
    refresh,
    listLoading,
    rows,
    pageIds,
    counts: data?.counts,
    selectStatus: (next: CatalogStatusFilter) => {
      setStatus(next);
      setPage(1);
    },
    clearToolbarFilters,
    sheetActiveCount,
    clearSheetFilters,
    clearAllFilters: () => {
      setSearch("");
      setStatus("todos");
      setDepartmentId("todos");
      setPriority("todas");
    },
  };
}

export type MotivoCatalog = ReturnType<typeof useMotivoCatalog>;
