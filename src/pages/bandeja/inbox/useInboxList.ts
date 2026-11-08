import { useEffect, useEffectEvent, useRef, useState } from "react";
import { emailsApi, type EmailQuery } from "../../../api/emails";
import { useEmailCounts } from "../../../context/useEmailCounts";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useLoadErrorReceipt } from "../../../hooks/useNoticeReceipts";
import { usePagedList } from "../../../hooks/usePagedList";
import type { EmailListResponse } from "../../../types/api";
import { EMPTY_FILTERS, countActive, toQueryParams, type AdvancedFilters } from "../filterCriteria";
import type { FolderKey, TicketFilter } from "./inboxModel";

/** Conversaciones de la carpeta con búsqueda, filtros y paginación; se relee ante cada aviso de la bandeja. */
export function useInboxList(folder: FolderKey) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<AdvancedFilters>(EMPTY_FILTERS);
  const [ticketFilter, setTicketFilter] = useState<TicketFilter>("todos");
  const [pageSize, setPageSize] = useState(10);
  const { setFolderCounts, onInboxChanged } = useEmailCounts();
  const debouncedSearch = useDebouncedValue(search).trim();

  const { data, isStale, error, page, setPage, refresh } = usePagedList<EmailQuery, EmailListResponse>({
    fetch: emailsApi.list,
    criteria: {
      pageSize,
      folder,
      filter: ticketFilter,
      search: debouncedSearch || undefined,
      ...toQueryParams(filters),
    },
    fallbackError: "No se pudo cargar la bandeja",
  });

  useLoadErrorReceipt(error, "bandeja-list", refresh);

  // Al volver a la vista viva no se republican contadores viejos: solo los de una respuesta nueva.
  const publishedCountsRef = useRef<EmailListResponse["folderCounts"] | null>(null);
  useEffect(() => {
    const counts = data?.folderCounts;
    if (!counts || counts === publishedCountsRef.current) return;
    publishedCountsRef.current = counts;
    setFolderCounts(counts);
  }, [data?.folderCounts, setFolderCounts]);

  // El aviso llega en cualquier momento: se relee con la recarga vigente sin resuscribirse.
  const onChanged = useEffectEvent(() => refresh());
  useEffect(() => onInboxChanged(() => onChanged()), [onInboxChanged]);

  return {
    search,
    setSearch,
    filters,
    setFilters,
    ticketFilter,
    setTicketFilter,
    pageSize,
    setPageSize,
    data,
    page,
    setPage,
    refresh,
    rows: isStale ? [] : (data?.items ?? []),
    listLoading: data === null || isStale,
    /** Sin búsqueda ni filtros avanzados: una lista vacía es una carpeta vacía. */
    unfiltered: !debouncedSearch && countActive(filters) === 0,
    clearSearch: () => {
      setSearch("");
      setFilters(EMPTY_FILTERS);
    },
  };
}
