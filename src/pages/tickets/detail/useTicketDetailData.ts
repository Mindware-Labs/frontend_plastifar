import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../../../api/client";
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

/** El ticket ya no existe o dejó de ser accesible: lo único que justifica tirar una ficha ya cargada. */
const isGone = (err: unknown) => err instanceof ApiError && (err.status === 403 || err.status === 404);

/** Carga el ticket, lo recarga ante avisos del hub y lleva la cuenta de tareas. */
export function useTicketDetailData(ticketId: number | null): TicketDetailData {
  const [ticket, setTicket] = useState<TicketDetailResponse | null>(null);
  const [loading, setLoading] = useState(ticketId != null);
  const [error, setError] = useState<string | null>(ticketId != null ? null : "Identificador de ticket no válido.");
  const [tasksCount, setTasksCount] = useState(0);
  const [openTasksCount, setOpenTasksCount] = useState(0);

  // Varias recargas seguidas (avisos del hub, acciones propias) solo dejan pintar la ultima pedida.
  const refreshSeq = useRef(0);
  const loadedRef = useRef(false);
  const refreshTicket = useCallback(async () => {
    if (!ticketId) return;
    const seq = ++refreshSeq.current;
    // Las tareas se piden a la par, pero la ficha no espera por ellas para pintarse.
    const tasksRequest = ticketsApi.getTasks(ticketId).catch(() => null);
    try {
      const ticketData = await ticketsApi.getById(ticketId);
      if (seq !== refreshSeq.current) return;
      loadedRef.current = true;
      setTicket(ticketData);
      setError(null);
      setLoading(false);
    } catch (err) {
      if (seq !== refreshSeq.current) return;
      // Una recarga fallida por red o servidor no tira la ficha ya cargada.
      if (!loadedRef.current || isGone(err)) setError(err instanceof Error ? err.message : LOAD_ERROR);
      setLoading(false);
      return;
    }
    const tasksData = await tasksRequest;
    if (seq !== refreshSeq.current || !tasksData) return;
    setTasksCount(tasksData.length);
    setOpenTasksCount(tasksData.filter((t) => t.status === "Pendiente" || t.status === "EnProgreso").length);
  }, [ticketId]);

  useEffect(() => {
    void refreshTicket();
  }, [refreshTicket]);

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
