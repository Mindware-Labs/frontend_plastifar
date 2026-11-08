import { clientsApi, type ClientQuery } from "../../../api/clients";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { usePagedList } from "../../../hooks/usePagedList";
import { useSort } from "../../../hooks/useSort";
import { useUrlNumber, useUrlState } from "../../../hooks/useUrlState";
import { idParam } from "../../../lib/idParam";
import { PAGE_SIZES } from "../../../lib/pageSizes";
import type { ClientListResponse } from "../../../types/clients";
import {
  CHIP_KEYS,
  CHIP_TO_STATUS,
  FOCUS_KEYS,
  parseClientSortValue,
  TYPE_KEYS,
  type ClientChipKey,
  type ClientFocusKey,
  type ClientSortKey,
} from "./clientListModel";

/** Directorio paginado; los criterios viven en la URL para que volver desde la ficha deje el listado como estaba. */
export function useClientDirectory() {
  const [search, setSearch] = useUrlState<string>("q", "");
  const [salesRepId, setSalesRepId] = useUrlState<string>("vendedor", "todos");
  const [type, setType] = useUrlState<string>("tipo", "todos", TYPE_KEYS);
  const [chip, setChip] = useUrlState<ClientChipKey>("estado", "todos", CHIP_KEYS);
  const [focus, setFocus] = useUrlState<ClientFocusKey>("enfoque", "todos", FOCUS_KEYS);
  const { sort, sortOf, setSort } = useSort<ClientSortKey>("actividad", "desc");
  const [pageSize, setPageSize] = useUrlNumber("tam", 10, PAGE_SIZES);
  const debouncedSearch = useDebouncedValue(search).trim();

  const { data, isStale, error, setPage, refresh } = usePagedList<ClientQuery, ClientListResponse>({
    fetch: clientsApi.list,
    criteria: {
      pageSize,
      search: debouncedSearch || undefined,
      salesRepId: idParam(salesRepId),
      type: type === "todos" ? undefined : type,
      status: CHIP_TO_STATUS[chip],
      focus: focus === "todos" ? undefined : focus,
      sort: sort.key,
      dir: sort.dir,
    },
    fallbackError: "No se pudieron cargar los clientes",
    pageKey: "pagina",
  });

  /** Quita solo lo del panel; la busqueda y las pastillas no se tocan. */
  function clearNarrowFilters() {
    setSalesRepId("todos");
    setType("todos");
    setPage(1);
  }

  return {
    search,
    setSearch,
    salesRepId,
    setSalesRepId,
    type,
    setType,
    chip,
    focus,
    sortOf,
    sortValue: `${sort.key}:${sort.dir}`,
    pageSize,
    setPageSize,
    data,
    error,
    setPage,
    refresh,
    listLoading: data === null || isStale,
    rows: isStale ? [] : (data?.items ?? []),
    counts: data?.counts,
    unfiltered: chip === "todos" && focus === "todos" && salesRepId === "todos" && type === "todos" && !debouncedSearch,
    /** Hay algo que el botón «Limpiar» de la barra puede quitar. */
    hasToolbarFilters: Boolean(search) || salesRepId !== "todos" || type !== "todos" || focus !== "todos",
    selectChip: (next: ClientChipKey) => {
      setChip(next);
      setPage(1);
    },
    changeSort: (value: string) => {
      setSort(parseClientSortValue(value));
      setPage(1);
    },
    changeFocus: (value: string) => {
      setFocus(value as ClientFocusKey);
      setPage(1);
    },
    clearToolbarFilters: () => {
      setSearch("");
      clearNarrowFilters();
      setFocus("todos");
    },
    /** Quita los cinco recortes de una vez: es la salida del estado vacio. */
    clearFilters: () => {
      setSearch("");
      setSalesRepId("todos");
      setType("todos");
      setChip("todos");
      setFocus("todos");
      setPage(1);
    },
  };
}

export type ClientDirectory = ReturnType<typeof useClientDirectory>;
