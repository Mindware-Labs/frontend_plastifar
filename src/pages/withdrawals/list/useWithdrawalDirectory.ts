import { useMemo, useState } from "react";
import { withdrawalsApi, type WithdrawalListResponse, type WithdrawalQuery } from "../../../api/withdrawals";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useEnterpriseListReturnRestore } from "../../../hooks/useEnterpriseListReturnRestore";
import { usePagedList } from "../../../hooks/usePagedList";
import { useSort } from "../../../hooks/useSort";
import { parseSortParam } from "../../../lib/sortValue";
import {
  DEFAULT_WITHDRAWAL_SORT_VALUE,
  parseWithdrawalListState,
  withdrawalCriteria,
  withdrawalNarrowCount,
  type WithdrawalChipKey,
  type WithdrawalFilters,
  type WithdrawalSortKey,
} from "./withdrawalListModel";

/** Solicitudes de retiro con sus filtros, el resumen lateral abierto y el regreso desde la ficha completa. */
export function useWithdrawalDirectory() {
  const [search, setSearch] = useState("");
  const [clientId, setClientId] = useState("");
  const [sellerId, setSellerId] = useState("");
  const [reason, setReason] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [chip, setChip] = useState<WithdrawalChipKey>("todas");
  const { sort, sortOf, setSort } = useSort<WithdrawalSortKey>("fecha", "desc");
  const [pageSize, setPageSize] = useState(10);
  const [summaryId, setSummaryId] = useState<number | null>(null);
  const debouncedSearch = useDebouncedValue(search).trim();

  const filters: WithdrawalFilters = { search, clientId, sellerId, reason, from, to, chip, pageSize, sort };

  const { data, isStale, error, page, setPage, refresh } = usePagedList<WithdrawalQuery, WithdrawalListResponse>({
    fetch: withdrawalsApi.list,
    criteria: withdrawalCriteria(filters, debouncedSearch),
    fallbackError: "No se pudieron cargar las solicitudes de retiro. Vuelve a intentarlo.",
  });

  const listLoading = data === null || isStale;
  const rows = useMemo(() => (isStale ? [] : (data?.items ?? [])), [data?.items, isStale]);
  const pageIds = useMemo(() => rows.map((r) => r.id), [rows]);

  const { listEnterMotion } = useEnterpriseListReturnRestore({
    applyListState: (state) => {
      const restored = parseWithdrawalListState(state);
      if (restored.search !== undefined) setSearch(restored.search);
      if (restored.clientId !== undefined) setClientId(restored.clientId);
      if (restored.sellerId !== undefined) setSellerId(restored.sellerId);
      if (restored.reason !== undefined) setReason(restored.reason);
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

  const narrowCount = withdrawalNarrowCount(filters);
  const sortValue = `${sort.key}:${sort.dir}`;

  /** Quita los filtros del panel y la búsqueda; el estado de la cabecera se conserva. */
  const clearFilters = () => {
    setSearch("");
    setClientId("");
    setSellerId("");
    setReason("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  return {
    filters,
    setSearch,
    setClientId,
    setSellerId,
    setReason,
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
      const next = parseSortParam<WithdrawalSortKey>(value);
      if (next) setSort(next);
    },
    /** Filtros del panel del teléfono activos: los de la barra y un orden distinto del inicial. */
    sheetActiveCount: narrowCount + (sortValue !== DEFAULT_WITHDRAWAL_SORT_VALUE ? 1 : 0),
    clearSheetFilters: () => {
      setClientId("");
      setSellerId("");
      setReason("");
      setFrom("");
      setTo("");
      setPage(1);
      setSort({ key: "fecha", dir: "desc" });
    },
    summaryId,
    setSummaryId,
    listEnterMotion,
    selectChip: (next: WithdrawalChipKey) => {
      setChip(next);
      setPage(1);
    },
    clearFilters,
  };
}

export type WithdrawalDirectory = ReturnType<typeof useWithdrawalDirectory>;
