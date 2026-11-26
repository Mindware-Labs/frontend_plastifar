import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { ticketsApi } from "../../../api/tickets";
import { useActiveTicketTopicsCatalog, usePlantsCatalog } from "../../../lib/catalogQueries";
import type { TicketProductResponse, TicketTopicResponse } from "../../../types/api";
import type { CustomerClaim } from "../../../types/claims";
import type { Plant } from "../../../types/settings";
import { claimTopicOptions } from "./claimFormValues";
import { claimAreaOptions, plantTileOptions } from "./claimOptions";

const EMPTY_PLANTS: Plant[] = [];
const EMPTY_TOPICS: TicketTopicResponse[] = [];
const EMPTY_TICKET_PRODUCTS: TicketProductResponse[] = [];

/** Catálogos del formulario (plantas, motivos y productos del ticket), compartidos con la lista; si fallan quedan vacíos. */
export function useClaimCatalogs(ticketId: number, ticketProductsProp: TicketProductResponse[] | undefined, claim: CustomerClaim | undefined) {
  const plantsQuery = usePlantsCatalog();
  /** null mientras cargan: la lista de plantas muestra su estado de carga. */
  const plants: Plant[] | null = plantsQuery.data ?? (plantsQuery.isError ? EMPTY_PLANTS : null);
  const topics = useActiveTicketTopicsCatalog().data ?? EMPTY_TOPICS;

  // Sin productos del ticket por props, se piden al ticket para las pestañas del buscador.
  const ticketQuery = useQuery({
    queryKey: ["tickets", ticketId],
    queryFn: () => ticketsApi.getById(ticketId),
    enabled: ticketProductsProp === undefined,
  });
  const fetchedProducts = ticketQuery.data
    ? (ticketQuery.data.products ?? EMPTY_TICKET_PRODUCTS)
    : ticketQuery.isError
      ? EMPTY_TICKET_PRODUCTS
      : undefined;

  const savedTopicId = claim?.topicId;
  const savedReason = claim?.reason;
  const topicOptions = useMemo(
    () => claimTopicOptions(topics, savedTopicId ? { id: savedTopicId, reason: savedReason ?? "" } : null),
    [topics, savedTopicId, savedReason],
  );
  const savedPlants = claim?.plants;
  const plantOptions = useMemo(() => plantTileOptions(plants, savedPlants), [plants, savedPlants]);

  const areaOptions = claimAreaOptions(claim?.affectedAreas);

  return { plants, topics, topicOptions, plantOptions, areaOptions, ticketProducts: ticketProductsProp ?? fetchedProducts };
}
