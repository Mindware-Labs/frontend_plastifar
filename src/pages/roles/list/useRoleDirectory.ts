import { useState } from "react";
import { rolesApi, type RoleQuery } from "../../../api/roles";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useLoadErrorReceipt } from "../../../hooks/useNoticeReceipts";
import { usePagedList } from "../../../hooks/usePagedList";
import type { RoleListResponse } from "../../../types/api";
import type { FilterKey } from "./roleListModel";

/** Listado paginado de roles con su búsqueda y filtro de estado. */
export function useRoleDirectory() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("todos");
  const [pageSize, setPageSize] = useState(10);
  const debouncedSearch = useDebouncedValue(search).trim();

  const { data, isStale, error, setPage, refresh } = usePagedList<RoleQuery, RoleListResponse>({
    fetch: rolesApi.list,
    criteria: { pageSize, search: debouncedSearch || undefined, status: filter, sort: "recientes" },
    fallbackError: "No se pudieron cargar los roles",
  });

  // El aviso en línea cubre la carga inicial; el toast solo avisa cuando
  // la tabla sigue mostrando datos previos y el aviso no se ve.
  useLoadErrorReceipt(data === null || isStale ? null : error, "roles-list", refresh);

  const listLoading = data === null || isStale;
  const rows = isStale ? [] : (data?.items ?? []);
  const counts = data?.counts;
  const unfiltered = filter === "todos" && !debouncedSearch;

  return {
    search,
    setSearch,
    filter,
    setFilter,
    pageSize,
    setPageSize,
    data,
    error,
    setPage,
    refresh,
    listLoading,
    rows,
    counts,
    unfiltered,
  };
}
