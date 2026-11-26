import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { TicketsPage } from "./TicketsPage";
import { rememberTicketsList, ticketOriginFromPath } from "./ticketLegacy";

/** Misma instancia al alternar /tickets y /tickets/historico (transición fluida). */
export function TicketsListLayout() {
  const { pathname } = useLocation();
  const origin = ticketOriginFromPath(pathname);
  useEffect(() => rememberTicketsList(pathname), [pathname]);
  return <TicketsPage origin={origin} />;
}
