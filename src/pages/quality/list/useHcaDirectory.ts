import { useMemo, useState } from "react";
import { qualityApi } from "../../../api/quality";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useEnterpriseListReturnRestore } from "../../../hooks/useEnterpriseListReturnRestore";
import { usePagedList } from "../../../hooks/usePagedList";
import { useSort } from "../../../hooks/useSort";
import { parseSortParam } from "../../../lib/sortValue";
import type { HcaQuery, SheetListResponse } from "../../../types/quality";
import {
  DEFAULT_HCA_SORT_VALUE,
  hcaCriteria,
  narrowFiltersCount,
  parseHcaListState,
  type HcaChipKey,
  type HcaFilters,
  type HcaSortKey,
} from "./hcaListModel";

/** Listado de HCA con sus filtros, el resumen lateral abierto y el regreso desde la ficha completa. */
export function useHcaDirectory() {
  const [search, setSearch] = useState("");
  const [clientId, setClientId] = useState("todos");
  const [productId, setProductId] = useState("todos");
  const [plantId, setPlantId] = useState("todas");
  const [productLineId, setProductLineId] = useState("todas");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [chip, setChip] = useState<HcaChipKey>("todas");
  const { sort, sortOf, setSort } = useSort<HcaSortKey>("fecha", "desc");
  const [pageSize, setPageSize] = useState(10);
  const [summarySheetId, setSummarySheetId] = useState<number | null>(null);
  const debouncedSearch = useDebouncedValue(search).trim();

  const filters: HcaFilters = { search, clientId, productId, plantId, productLineId, from, to, chip, pageSize, sort };

  const { data, isStale, error, page, setPage, refresh } = usePagedList<HcaQuery, SheetListResponse>({
    fetch: qualityApi.sheets.list,
    criteria: hcaCriteria(filters, debouncedSearch),
    fallbackError: "No se pudieron cargar las HCA. Vuelve a intentarlo.",
  });

  const listLoading = data === null || isStale;
  const rows = useMemo(() => (isStale ? [] : (data?.items ?? [])), [data?.items, isStale]);

  const { listEnterMotion } = useEnterpriseListReturnRestore({
    applyListState: (state) => {
      const restored = parseHcaListState(state);
      if (restored.search !== undefined) setSearch(restored.search);
      if (restored.clientId !== undefined) setClientId(restored.clientId);
      if (restored.productId !== undefined) setProductId(restored.productId);
      if (restored.plantId !== undefined) setPlantId(restored.plantId);
      if (restored.productLineId !== undefined) setProductLineId(restored.productLineId);
      if (restored.from !== undefined) setFrom(restored.from);
      if (restored.to !== undefined) setTo(restored.to);
      if (restored.chip !== undefined) setChip(restored.chip);
      if (restored.pageSize !== undefined) setPageSize(restored.pageSize);
      if (restored.sort) setSort(restored.sort);
    },
    setPage,
    openSummary: setSummarySheetId,
    listReady: !listLoading && data !== null,
  });

  const narrowCount = narrowFiltersCount(filters);
  const sortValue = `${sort.key}:${sort.dir}`;

  const clearNarrowFilters = () => {
    setClientId("todos");
    setProductId("todos");
    setPlantId("todas");
    setProductLineId("todas");
    setFrom("");
    setTo("");
  };

  return {
    filters,
    setSearch,
    setClientId,
    setProductId,
    setPlantId,
    setProductLineId,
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
    counts: data?.counts,
    narrowCount,
    unfiltered: chip === "todas" && narrowCount === 0 && !debouncedSearch,
    sortValue,
    changeSort: (value: string) => {
      const next = parseSortParam<HcaSortKey>(value);
      if (next) setSort(next);
    },
    /** Filtros del panel del teléfono activos: los de la barra y un orden distinto del inicial. */
    sheetActiveCount: narrowCount + (sortValue !== DEFAULT_HCA_SORT_VALUE ? 1 : 0),
    clearSheetFilters: () => {
      clearNarrowFilters();
      setSort({ key: "fecha", dir: "desc" });
    },
    summarySheetId,
    setSummarySheetId,
    listEnterMotion,
    selectChip: (next: HcaChipKey) => {
      setChip(next);
      setPage(1);
    },
    clearToolbarFilters: () => {
      setSearch("");
      clearNarrowFilters();
    },
    clearAllFilters: () => {
      setSearch("");
      setChip("todas");
      clearNarrowFilters();
    },
  };
}

export type HcaDirectory = ReturnType<typeof useHcaDirectory>;
