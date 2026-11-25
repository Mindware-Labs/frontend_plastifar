import { useMemo, useState } from "react";
import { discrepanciesApi, type DiscrepancyListResponse, type DiscrepancyQuery } from "../../../api/discrepancies";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useEnterpriseListReturnRestore } from "../../../hooks/useEnterpriseListReturnRestore";
import { usePagedList } from "../../../hooks/usePagedList";
import { useSort } from "../../../hooks/useSort";
import { parseSortParam } from "../../../lib/sortValue";
import {
  DEFAULT_DISCREPANCY_SORT_VALUE,
  discrepancyCriteria,
  discrepancyNarrowCount,
  parseDiscrepancyListState,
  type DiscrepancyChipKey,
  type DiscrepancyFilters,
  type DiscrepancySortKey,
} from "./discrepancyListModel";

/** Investigaciones de discrepancia con sus filtros, el resumen lateral abierto y el regreso desde la ficha completa. */
export function useDiscrepancyDirectory() {
  const [search, setSearch] = useState("");
  const [clientId, setClientId] = useState("todos");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [chip, setChip] = useState<DiscrepancyChipKey>("todas");
  const { sort, sortOf, setSort } = useSort<DiscrepancySortKey>("fecha", "desc");
  const [pageSize, setPageSize] = useState(10);
  const [summaryId, setSummaryId] = useState<number | null>(null);
  const debouncedSearch = useDebouncedValue(search).trim();

  const filters: DiscrepancyFilters = { search, clientId, from, to, chip, pageSize, sort };

  const { data, isStale, error, page, setPage, refresh } = usePagedList<DiscrepancyQuery, DiscrepancyListResponse>({
    fetch: discrepanciesApi.list,
    criteria: discrepancyCriteria(filters, debouncedSearch),
    fallbackError: "No se pudieron cargar las investigaciones. Vuelve a intentarlo.",
  });

  const listLoading = data === null || isStale;
  const rows = useMemo(() => (isStale ? [] : (data?.items ?? [])), [data?.items, isStale]);
  const pageIds = useMemo(() => rows.map((r) => r.id), [rows]);

  const { listEnterMotion } = useEnterpriseListReturnRestore({
    applyListState: (state) => {
      const restored = parseDiscrepancyListState(state);
      if (restored.search !== undefined) setSearch(restored.search);
      if (restored.clientId !== undefined) setClientId(restored.clientId);
      if (restored.from !== undefined) setFrom(restored.from);
      if (restored.to !== undefined) setTo(restored.to);
      if (restored.chip !== undefined) setChip(restored.chip);
      if (restored.pageSize !== undefined) setPageSize(restored.pageSize);
      if (restored.sort) setSort(restored.sort);
    },
    setPage,
    openSummary: setSummaryId,
    listReady: !listLoading && data !== null,
  });

  const narrowCount = discrepancyNarrowCount(filters);
  const sortValue = `${sort.key}:${sort.dir}`;

  /** Quita los filtros del panel y la búsqueda; el estado de la cabecera se conserva. */
  const clearFilters = () => {
    setSearch("");
    setClientId("todos");
    setFrom("");
    setTo("");
    setPage(1);
  };

  return {
    filters,
    setSearch,
    setClientId,
    setFrom,
    setTo,
    setPageSize,
    sortOf,
    data,
    error,
    page,
    setPage,
    refresh,
    listLoading,
    rows,
    pageIds,
    counts: data?.counts,
    narrowCount,
    unfiltered: chip === "todas" && narrowCount === 0 && !debouncedSearch,
    sortValue,
    changeSort: (value: string) => {
      const next = parseSortParam<DiscrepancySortKey>(value);
      if (next) setSort(next);
    },
    /** Filtros del panel del teléfono activos: los de la barra y un orden distinto del inicial. */
    sheetActiveCount: narrowCount + (sortValue !== DEFAULT_DISCREPANCY_SORT_VALUE ? 1 : 0),
    clearSheetFilters: () => {
      setClientId("todos");
      setFrom("");
      setTo("");
      setPage(1);
      setSort({ key: "fecha", dir: "desc" });
    },
    summaryId,
    setSummaryId,
    listEnterMotion,
    selectChip: (next: DiscrepancyChipKey) => {
      setChip(next);
      setPage(1);
    },
    clearFilters,
  };
}

export type DiscrepancyDirectory = ReturnType<typeof useDiscrepancyDirectory>;
