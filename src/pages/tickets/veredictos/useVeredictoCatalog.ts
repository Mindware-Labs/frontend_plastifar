import { useMemo, useState } from "react";
import { ticketVerdictsApi, type TicketVerdictQuery } from "../../../api/ticketVerdicts";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useLoadErrorReceipt } from "../../../hooks/useNoticeReceipts";
import { usePagedList } from "../../../hooks/usePagedList";
import type { TicketVerdictListResponse } from "../../../types/api";
import type { CatalogStatusFilter } from "../catalog/catalogModel";

/** Catálogo de veredictos paginado con búsqueda y estado. */
export function useVeredictoCatalog() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CatalogStatusFilter>("todos");
  const [pageSize, setPageSize] = useState(10);
  const debouncedSearch = useDebouncedValue(search, 300).trim();

  const { data, isStale, error, setPage, refresh } = usePagedList<TicketVerdictQuery, TicketVerdictListResponse>({
    fetch: ticketVerdictsApi.list,
    criteria: { pageSize, search: debouncedSearch || undefined, status, sort: "recientes" },
    fallbackError: "No se pudieron cargar los veredictos",
  });

  useLoadErrorReceipt(error, "veredictos-list", refresh);

  const listLoading = data === null || isStale;
  const rows = useMemo(() => (isStale ? [] : (data?.items ?? [])), [data?.items, isStale]);
  const pageIds = useMemo(() => rows.map((row) => row.id), [rows]);

  return {
    search,
    setSearch,
    status,
    pageSize,
    setPageSize,
    data,
    error,
    setPage,
    refresh,
    listLoading,
    rows,
    pageIds,
    counts: data?.counts,
    isFiltered: Boolean(debouncedSearch || status !== "todos"),
    selectStatus: (next: CatalogStatusFilter) => {
      setStatus(next);
      setPage(1);
    },
    clearFilters: () => {
      setSearch("");
      setStatus("todos");
    },
  };
}
