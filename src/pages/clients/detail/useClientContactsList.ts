import { useState } from "react";
import { clientsApi, type ContactListResponse, type ContactQuery } from "../../../api/clients";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { usePagedList } from "../../../hooks/usePagedList";
import { contactStatusFilter, type ContactChipKey } from "./clientDetailModel";

/** Contactos del cliente paginados en servidor, con búsqueda y filtro de estado. */
export function useClientContactsList(clientId: number) {
  const [search, setSearch] = useState("");
  const [chip, setChip] = useState<ContactChipKey>("todos");
  const [pageSize, setPageSize] = useState(10);
  const debouncedSearch = useDebouncedValue(search).trim();

  const { data: page, isStale, error, setPage, refresh } = usePagedList<ContactQuery, ContactListResponse>({
    // Con el id del cliente: si no, la ficha de otro cliente mostraría por un momento estos contactos.
    queryKey: ["clients", clientId, "contacts"],
    fetch: (query) => clientsApi.contacts.list(clientId, query),
    criteria: {
      pageSize,
      search: debouncedSearch || undefined,
      status: contactStatusFilter(chip),
      sort: "recientes",
    },
    fallbackError: "No se pudieron cargar los contactos",
  });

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
    loading: page === null || isStale,
    rows: isStale ? [] : (page?.items ?? []),
    counts: page?.counts,
    /** Sin filtro ni búsqueda: una lista vacía significa que no hay contactos. */
    unfiltered: chip === "todos" && !debouncedSearch,
  };
}

export type ClientContactsList = ReturnType<typeof useClientContactsList>;
