import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { ticketsApi } from "../../../api/tickets";
import { cacheTicketInfo, getCachedTicketInfo } from "../../../lib/discrepancies";
import type { LoadDiscrepancy } from "../../../types/discrepancies";
import { deriveTicketNumber, parseTicketLabel, scopeDisplayCode } from "./ticketLabel";

interface UseDiscrepancyTicketOptions {
  discrepancy: LoadDiscrepancy | undefined;
  ticketId: number | undefined;
  fixedTicketLabel: string | undefined;
  ticketClientName: string | undefined;
  ticketClientId: number | undefined;
  formHostKind: "ticket" | "task";
}

/** Ticket del caso y su cliente: se resuelven al instante desde props o caché y, si falta el cliente, se piden. */
export function useDiscrepancyTicket({
  discrepancy,
  ticketId,
  fixedTicketLabel,
  ticketClientName,
  ticketClientId,
  formHostKind,
}: UseDiscrepancyTicketOptions) {
  const initialTicketId = discrepancy ? discrepancy.ticketId : ticketId;
  const cached = initialTicketId ? getCachedTicketInfo(initialTicketId) : undefined;
  const initialTicketLabel =
    fixedTicketLabel ??
    (discrepancy ? `${discrepancy.ticketNumber} · ${discrepancy.ticketSubject}` : undefined) ??
    cached?.label;
  const initialClientName = ticketClientName || discrepancy?.clientName || cached?.clientName || undefined;
  const initialClientId = ticketClientId || discrepancy?.clientId || cached?.clientId || undefined;

  const [ticketLabel, setTicketLabel] = useState<string | undefined>(initialTicketLabel);
  const [clientName, setClientName] = useState<string | undefined>(initialClientName);
  const [clientId, setClientId] = useState<number | undefined>(initialClientId);

  const scopeCode = useMemo(() => scopeDisplayCode(formHostKind, fixedTicketLabel), [formHostKind, fixedTicketLabel]);
  const derivedTicketNumber = deriveTicketNumber(scopeCode, discrepancy?.ticketNumber, ticketLabel);
  const parsedTicketInfo = useMemo(
    () => parseTicketLabel(ticketLabel, derivedTicketNumber),
    [ticketLabel, derivedTicketNumber],
  );

  // Escritura idempotente: deja el rótulo listo para otras fichas que abran el mismo ticket.
  if (initialTicketId && initialTicketLabel) {
    cacheTicketInfo(initialTicketId, initialTicketLabel, initialClientName, initialClientId);
  }

  // Se repite al quitar el ticket, pero comparte la petición y la caché con el resto de la app.
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!initialTicketId || clientName) return;
    queryClient
      .fetchQuery({ queryKey: ["tickets", initialTicketId], queryFn: () => ticketsApi.getById(initialTicketId) })
      .then((t) => {
        const label = `${t.number} · ${t.subject}`;
        setTicketLabel(label);
        cacheTicketInfo(t.id, label, t.clientName, t.clientId);
        if (t.clientName) setClientName(t.clientName);
        if (t.clientId) setClientId(t.clientId);
      })
      .catch(() => {});
  }, [initialTicketId, clientName, queryClient]);

  /** Ticket elegido en el buscador; la pista de la opción trae el nombre del cliente. */
  const selectTicket = (label: string, clientHint: string | undefined) => {
    setTicketLabel(label);
    if (clientHint) setClientName(clientHint);
  };

  const clearTicket = () => {
    setTicketLabel(undefined);
    setClientName(undefined);
  };

  return {
    initialTicketId,
    initialClientId,
    ticketLabel,
    clientName,
    clientId,
    scopeCode,
    derivedTicketNumber,
    parsedTicketInfo,
    selectTicket,
    clearTicket,
  };
}
