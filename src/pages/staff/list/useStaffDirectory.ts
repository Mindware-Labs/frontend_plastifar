import { staffApi, type StaffQuery } from "../../../api/staff";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useLoadErrorReceipt } from "../../../hooks/useNoticeReceipts";
import { usePagedList } from "../../../hooks/usePagedList";
import { useSort } from "../../../hooks/useSort";
import { useUrlNumber, useUrlState } from "../../../hooks/useUrlState";
import { idParam } from "../../../lib/idParam";
import { PAGE_SIZES } from "../../../lib/pageSizes";
import type { StaffListResponse } from "../../../types/api";
import { FILTER_KEYS, parseStaffSortValue, type StaffFilterKey, type StaffSortKey } from "./staffListModel";

/** Personal paginado con criterios en la URL, para que volver desde la ficha deje el listado como estaba. */
export function useStaffDirectory() {
  const [search, setSearch] = useUrlState<string>("q", "");
  const [filter, setFilter] = useUrlState<StaffFilterKey>("estado", "todos", FILTER_KEYS);
  const [departmentParam, setDepartmentParam] = useUrlState<string>("departamento", "todos");
  const departmentId: number | "todos" = idParam(departmentParam) ?? "todos";
  const { sort, sortOf, setSort } = useSort<StaffSortKey>("recientes", "desc");
  const [pageSize, setPageSize] = useUrlNumber("tam", 10, PAGE_SIZES);
  const debouncedSearch = useDebouncedValue(search).trim();

  const { data, isStale, error, setPage, refresh } = usePagedList<StaffQuery, StaffListResponse>({
    fetch: staffApi.list,
    criteria: {
      pageSize,
      search: debouncedSearch || undefined,
      departmentId: departmentId === "todos" ? undefined : departmentId,
      status: filter,
      sort: sort.key,
      dir: sort.dir,
    },
    fallbackError: "No se pudo cargar el personal",
    pageKey: "pagina",
  });

  const listLoading = data === null || isStale;
  // El aviso en línea cubre la carga; el recibo solo avisa si la tabla sigue mostrando datos previos.
  useLoadErrorReceipt(listLoading ? null : error, "staff-list", refresh);

  return {
    search,
    setSearch,
    filter,
    departmentId,
    setDepartmentParam,
    sortOf,
    sortValue: `${sort.key}:${sort.dir}`,
    pageSize,
    setPageSize,
    data,
    error,
    setPage,
    refresh,
    listLoading,
    rows: isStale ? [] : (data?.items ?? []),
    counts: data?.counts,
    unfiltered: filter === "todos" && departmentId === "todos" && !debouncedSearch,
    selectFilter: (next: StaffFilterKey) => {
      setFilter(next);
      setPage(1);
    },
    changeSort: (value: string) => {
      setSort(parseStaffSortValue(value));
      setPage(1);
    },
    clearToolbarFilters: () => {
      setSearch("");
      setDepartmentParam("todos");
    },
    /** Quita los tres recortes de una vez: es la salida del estado vacío. */
    clearFilters: () => {
      setSearch("");
      setDepartmentParam("todos");
      setFilter("todos");
      setPage(1);
    },
  };
}

export type StaffDirectory = ReturnType<typeof useStaffDirectory>;
