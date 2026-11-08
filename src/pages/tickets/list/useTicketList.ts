import { useEffect } from "react";
import { ticketsApi } from "../../../api/tickets";
import { useEmailCounts } from "../../../context/useEmailCounts";
import { useLoadErrorReceipt } from "../../../hooks/useNoticeReceipts";
import { usePagedList } from "../../../hooks/usePagedList";
import type { TicketListItemResponse, TicketListResponse, TicketQuery } from "../../../types/api";

/** Página de tickets según los criterios; se relee ante cada aviso de tickets. */
export function useTicketList(criteria: Omit<TicketQuery, "page">) {
  const { onTicketsChanged } = useEmailCounts();
  const { data, isStale, error, setPage, refresh } = usePagedList<TicketQuery, TicketListResponse>({
    fetch: ticketsApi.list,
    criteria,
    fallbackError: "No se pudieron cargar los tickets",
  });

  useLoadErrorReceipt(error, "tickets-list", refresh);

  useEffect(() => onTicketsChanged(refresh), [onTicketsChanged, refresh]);

  const rows: TicketListItemResponse[] = isStale ? [] : (data?.items ?? []);
  return {
    data,
    error,
    setPage,
    refresh,
    rows,
    listLoading: data === null || isStale,
    counts: isStale ? undefined : data?.counts,
  };
}
