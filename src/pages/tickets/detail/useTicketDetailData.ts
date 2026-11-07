import { useCallback, useEffect, useRef, useState } from "react";
import { ticketsApi } from "../../../api/tickets";
import { useEmailCounts } from "../../../context/useEmailCounts";
import type { TicketDetailResponse } from "../../../types/api";

const LOAD_ERROR = "No se pudo cargar el detalle del ticket o no tienes permiso para acceder a su departamento.";

export interface TicketDetailData {
  ticket: TicketDetailResponse | null;
  loading: boolean;
  error: string | null;
  refreshTicket: () => Promise<void>;
  tasksCount: number;
  setTasksCount: (count: number) => void;
  /** Las que impiden solucionar o cancelar; la API además cuenta las tareas independientes ligadas. */
  openTasksCount: number;
}

/** Carga el ticket, lo recarga ante avisos del hub y lleva la cuenta de tareas. */
export function useTicketDetailData(ticketId: number | null): TicketDetailData {
  const [ticket, setTicket] = useState<TicketDetailResponse | null>(null);
  const [loading, setLoading] = useState(ticketId != null);
  const [error, setError] = useState<string | null>(ticketId != null ? null : "Identificador de ticket no válido.");
  const [tasksCount, setTasksCount] = useState(0);
  const [openTasksCount, setOpenTasksCount] = useState(0);

  // Varias recargas seguidas (avisos del hub, acciones propias) solo dejan pintar la ultima pedida.
  const refreshSeq = useRef(0);
  const refreshTicket = useCallback(async () => {
    if (!ticketId) return;
    const seq = ++refreshSeq.current;
    try {
      const [ticketData, tasksData] = await Promise.all([
        ticketsApi.getById(ticketId),
        ticketsApi.getTasks(ticketId).catch(() => null),
      ]);
      if (seq !== refreshSeq.current) return;
      setTicket(ticketData);
      if (tasksData) {
        setTasksCount(tasksData.length);
        setOpenTasksCount(tasksData.filter((t) => t.status === "Pendiente" || t.status === "EnProgreso").length);
      }
    } catch (err) {
      if (seq !== refreshSeq.current) return;
      setError(err instanceof Error ? err.message : LOAD_ERROR);
    }
  }, [ticketId]);

  useEffect(() => {
    if (!ticketId) return;
    let active = true;
    ticketsApi
      .getById(ticketId)
      .then((ticketData) => {
        if (!active) return;
        setTicket(ticketData);
        setError(null);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : LOAD_ERROR);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ticketId]);

  const { onTicketsChanged, onTicketStatusChanged, onTicketNewMessage } = useEmailCounts();
  useEffect(() => {
    if (!ticketId) return;
    const unsubs = [
      onTicketsChanged(() => void refreshTicket()),
      onTicketStatusChanged((notice) => {
        if (notice.ticketId === ticketId) void refreshTicket();
      }),
      onTicketNewMessage((notice) => {
        if (notice.ticketId === ticketId) void refreshTicket();
      }),
    ];
    return () => unsubs.forEach((unsub) => unsub());
  }, [ticketId, onTicketsChanged, onTicketStatusChanged, onTicketNewMessage, refreshTicket]);

  return { ticket, loading, error, refreshTicket, tasksCount, setTasksCount, openTasksCount };
}
