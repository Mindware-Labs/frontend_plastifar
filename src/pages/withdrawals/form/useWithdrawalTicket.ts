import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ticketsApi } from "../../../api/tickets";
import type { MerchandiseWithdrawal } from "../../../types/withdrawals";

interface UseWithdrawalTicketOptions {
  /** Ticket fijo (desde su ficha o en edición); sin él se elige en el buscador. */
  lockedTicketId?: number;
  fixedClientName?: string;
  fixedTicketNumber?: string;
  withdrawal?: MerchandiseWithdrawal;
}

/** Ticket de la solicitud con su número y empresa; si no vienen dados, se buscan en el ticket. */
export function useWithdrawalTicket({ lockedTicketId, fixedClientName, fixedTicketNumber, withdrawal }: UseWithdrawalTicketOptions) {
  const [selectedTicketId, setSelectedTicketId] = useState<string>(lockedTicketId ? String(lockedTicketId) : "");
  const [resolvedClientName, setResolvedClientName] = useState<string>(fixedClientName ?? withdrawal?.clientName ?? "");
  const [resolvedTicketNumber, setResolvedTicketNumber] = useState<string>(
    fixedTicketNumber ?? withdrawal?.ticketNumber ?? "",
  );

  const idToLookup = lockedTicketId ?? (selectedTicketId ? Number(selectedTicketId) : 0);
  const lookupEnabled = !!idToLookup && !(lockedTicketId && fixedClientName && fixedTicketNumber);
  const ticketQuery = useQuery({
    queryKey: ["tickets", idToLookup],
    queryFn: () => ticketsApi.getById(idToLookup),
    enabled: lookupEnabled,
  });
  // Una consulta desactivada aún devuelve lo cacheado: si no toca buscar, se ignora.
  const lookedUpTicket = lookupEnabled ? ticketQuery.data : undefined;
  // Arranca vacío: si el ticket ya estaba en caché al abrir, también se aplica.
  const [appliedLookup, setAppliedLookup] = useState<typeof lookedUpTicket>(undefined);
  if (lookedUpTicket !== appliedLookup) {
    setAppliedLookup(lookedUpTicket);
    if (lookedUpTicket?.clientName) setResolvedClientName(lookedUpTicket.clientName);
    if (lookedUpTicket?.number) setResolvedTicketNumber(lookedUpTicket.number);
  }

  const clearTicket = () => {
    setSelectedTicketId("");
    setResolvedClientName("");
    setResolvedTicketNumber("");
  };

  return {
    selectedTicketId,
    setSelectedTicketId,
    clearTicket,
    hasTicketContext: Boolean(lockedTicketId || selectedTicketId),
    companyName: resolvedClientName || fixedClientName || withdrawal?.clientName || "Se toma del ticket al guardar",
    displayTicketNumber: resolvedTicketNumber || fixedTicketNumber || withdrawal?.ticketNumber,
  };
}
