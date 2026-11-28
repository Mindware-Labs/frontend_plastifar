import { useState, type SyntheticEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ticketsApi } from "../../../api/tickets";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useEnterpriseListReturnRestore } from "../../../hooks/useEnterpriseListReturnRestore";
import { usePagedList } from "../../../hooks/usePagedList";
import { captureListScrollY, navigateToTicketFullView } from "../../../lib/enterpriseListReturn";
import type { TicketListItemResponse, TicketListResponse, TicketQuery } from "../../../types/api";
import {
  clientHistoryReturnSnapshot,
  isTicketChipKey,
  ticketStatusFilter,
  type TicketChipKey,
} from "./clientDetailModel";

/** Tickets del cliente con filtros, resumen lateral y regreso al listado desde la ficha completa. */
export function useClientTicketHistory(clientId: number, clientName: string | undefined) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [chip, setChip] = useState<TicketChipKey>("todos");
  const [pageSize, setPageSize] = useState(10);
  const [summaryTicketId, setSummaryTicketId] = useState<number | null>(null);
  const debouncedSearch = useDebouncedValue(search).trim();

  const { data: page, isStale, error, setPage, refresh } = usePagedList<TicketQuery, TicketListResponse>({
    fetch: (query) => ticketsApi.list(query),
    criteria: {
      clientId,
      pageSize,
      search: debouncedSearch || undefined,
      status: ticketStatusFilter(chip),
    },
    fallbackError: "No se pudieron cargar los tickets del cliente",
  });

  const loading = page === null || isStale;
  const rows = isStale ? [] : (page?.items ?? []);
  const counts = page?.counts;
  // Sin caer en client.ticketCount: ese cuenta todos los tickets y la lista solo los que puedes ver.
  const total = counts?.all ?? page?.total ?? null;

  useEnterpriseListReturnRestore({
    applyListState: (state) => {
      if (typeof state.ticketSearch === "string") setSearch(state.ticketSearch);
      if (isTicketChipKey(state.ticketChip)) setChip(state.ticketChip);
      if (typeof state.ticketPageSize === "number") setPageSize(state.ticketPageSize);
    },
    setPage,
    openSummary: setSummaryTicketId,
    listReady: !loading && page !== null,
  });

  const getReturnSnapshot = () => {
    if (summaryTicketId === null) return null;
    return clientHistoryReturnSnapshot({
      clientId,
      clientName,
      ticket: rows.find((t) => t.id === summaryTicketId),
      scrollY: captureListScrollY(),
      listState: {
        page: page?.page ?? 1,
        summaryId: summaryTicketId,
        ticketSearch: search,
        ticketChip: chip,
        ticketPageSize: pageSize,
      },
    });
  };

  /** El enlace del número o asunto (o la tarjeta en teléfono) abre la ficha completa en vez del resumen lateral. */
  const openFullView = (
    event: Pick<SyntheticEvent, "stopPropagation" | "preventDefault">,
    ticket: TicketListItemResponse,
  ) => {
    event.stopPropagation();
    event.preventDefault();
    const snapshot = clientHistoryReturnSnapshot({
      clientId,
      clientName,
      ticket,
      scrollY: captureListScrollY(),
      listState: { page: page?.page ?? 1, ticketSearch: search, ticketChip: chip, ticketPageSize: pageSize },
    });
    navigateToTicketFullView(navigate, `/tickets/${ticket.id}`, ticket.id, snapshot);
  };

  const clearFilters = () => {
    setSearch("");
    setChip("todos");
  };

  return {
    search,
    setSearch,
    chip,
    setChip,
    pageSize,
    setPageSize,
    page,
    error,
    setPage,
    refresh,
    loading,
    rows,
    counts,
    total,
    summaryTicketId,
    setSummaryTicketId,
    getReturnSnapshot,
    openFullView,
    clearFilters,
  };
}

export type ClientTicketHistory = ReturnType<typeof useClientTicketHistory>;
