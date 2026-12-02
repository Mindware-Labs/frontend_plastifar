import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import type { TicketQuery } from "../../../types/api";
import type { TicketFilterOption } from "../TicketFilterDropdown";
import type { TicketOriginFilter } from "../ticketLegacy";
import {
  ARRIVAL_PARAMS,
  parseArrival,
  parseSortValue,
  type TicketArrival,
  type TicketFilterKey,
  type TicketSort,
} from "./ticketListModel";

const DEFAULT_SORT: TicketSort = { key: "actividad", dir: "desc" };
const sortFor = (filter: TicketFilterKey): TicketSort => (filter === "por-vencer" ? { key: "sla", dir: "asc" } : DEFAULT_SORT);

/** Búsqueda, vista de estado, departamento, prioridad, motivo, orden y tamaño de página de la lista. */
export function useTicketListCriteria(origin: TicketOriginFilter, departmentOptions: TicketFilterOption[]) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const arrival = parseArrival(searchParams);
  const arrivalKey = arrival ? JSON.stringify(arrival) : null;
  const staffName = (location.state as { responsableNombre?: string } | null)?.responsableNombre;
  const staffOf = (from: TicketArrival | null) => (from?.staffId ? { id: from.staffId, name: staffName } : null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<TicketFilterKey>(() => arrival?.filter ?? "todos");
  // La vista y el motivo tienen control propio: solo llevan chip si los puso el enlace.
  const [filterFromLink, setFilterFromLink] = useState(() => arrival !== null && arrival.filter !== "todos");
  const [linkTopicId, setLinkTopicId] = useState(() => arrival?.topicId ?? null);
  const [staff, setStaff] = useState(() => staffOf(arrival));
  const [channel, setChannel] = useState(() => arrival?.channel ?? null);
  const [fromDate, setFromDate] = useState(() => arrival?.fromDate ?? null);
  const [includeHistory, setIncludeHistory] = useState(() => arrival?.includeHistory ?? false);
  const [departmentId, setDepartmentId] = useState<number | "todos">("todos");
  const [priority, setPriority] = useState<string>("todas");
  const [topicId, setTopicId] = useState<number | "todos">(() => arrival?.topicId ?? "todos");
  const [sort, setSort] = useState<TicketSort>(() => sortFor(arrival?.filter ?? "todos"));
  const [pageSize, setPageSize] = useState(9);
  const debouncedSearch = useDebouncedValue(search).trim();

  // Al llegar por enlace se descarta lo que hubiera puesto: la lista debe coincidir con la cifra pulsada.
  const [seenArrival, setSeenArrival] = useState(arrivalKey);
  const [arrivals, setArrivals] = useState(0);
  if (arrivalKey !== seenArrival) {
    setSeenArrival(arrivalKey);
    if (arrival) {
      setArrivals((count) => count + 1);
      setSearch("");
      setDepartmentId("todos");
      setPriority("todas");
      setTopicId(arrival.topicId ?? "todos");
      setLinkTopicId(arrival.topicId);
      setFilter(arrival.filter);
      setFilterFromLink(arrival.filter !== "todos");
      setStaff(staffOf(arrival));
      setChannel(arrival.channel);
      setFromDate(arrival.fromDate);
      setIncludeHistory(arrival.includeHistory);
      setSort(sortFor(arrival.filter));
    }
  }
  // Los parámetros se retiran de la URL para que repetir el clic vuelva a aplicarlos.
  useEffect(() => {
    if (arrivalKey === null) return;
    const next = new URLSearchParams(searchParams);
    ARRIVAL_PARAMS.forEach((name) => next.delete(name));
    setSearchParams(next, { replace: true });
  }, [arrivalKey, searchParams, setSearchParams]);

  // Un departamento que ya no está entre los que puede leer vuelve a «todos».
  if (departmentId !== "todos" && !departmentOptions.some((option) => Number(option.value) === departmentId)) {
    setDepartmentId("todos");
  }

  const queryCriteria: Omit<TicketQuery, "page"> = {
    pageSize,
    // Vaciar la búsqueda aplica al instante: al llegar por enlace no se consulta con el texto anterior.
    search: (search && debouncedSearch) || undefined,
    departmentId: departmentId === "todos" ? undefined : departmentId,
    priority: priority === "todas" ? undefined : priority,
    topicId: topicId === "todos" ? undefined : topicId,
    status: filter,
    assignedStaffId: staff?.id,
    channel: channel ?? undefined,
    fromDate: fromDate ?? undefined,
    origin: includeHistory ? undefined : origin,
    sort: sort.key,
    dir: sort.dir,
  };

  const chooseFilter = (next: TicketFilterKey) => {
    setFilter(next);
    setFilterFromLink(false);
  };
  const chooseTopic = (next: number | "todos") => {
    setTopicId(next);
    setLinkTopicId(null);
  };
  /** Quita lo que solo puede venir de un enlace. */
  const clearLinkOnly = () => {
    setStaff(null);
    setChannel(null);
    setFromDate(null);
    setIncludeHistory(false);
  };
  const clearFilters = () => {
    setSearch("");
    setDepartmentId("todos");
    setPriority("todas");
    chooseTopic("todos");
    clearLinkOnly();
    // «Limpiar» quita todo lo que tiene chip, también la vista puesta por el enlace.
    if (filterFromLink) {
      chooseFilter("todos");
      setSort(DEFAULT_SORT);
    }
  };

  return {
    search,
    setSearch,
    filter,
    setFilter: chooseFilter,
    /** Vista puesta por un enlace; null si no hay o ya se cambió a mano. */
    linkFilter: filterFromLink && filter !== "todos" ? filter : null,
    removeLinkFilter: () => {
      chooseFilter("todos");
      setSort(DEFAULT_SORT);
    },
    departmentId,
    setDepartmentId,
    priority,
    setPriority,
    topicId,
    setTopicId: chooseTopic,
    linkTopicId: linkTopicId !== null && linkTopicId === topicId ? linkTopicId : null,
    staff,
    clearStaff: () => setStaff(null),
    channel,
    clearChannel: () => setChannel(null),
    fromDate,
    clearFromDate: () => setFromDate(null),
    clearLinkOnly,
    includeHistory,
    excludeHistory: () => setIncludeHistory(false),
    /** La URL trae criterios en este render; y cuántas veces se han aplicado ya montada la lista. */
    arriving: arrival !== null,
    arrivals,
    pageSize,
    setPageSize,
    queryCriteria,
    sortValue: `${sort.key}:${sort.dir}`,
    changeSort: (value: string) => {
      const next = parseSortValue(value);
      if (next) setSort(next);
    },
    /** Hay búsqueda o algún filtro: una lista vacía es «sin coincidencias», no «sin tickets». */
    hasCriteria:
      Boolean(debouncedSearch) ||
      filter !== "todos" ||
      departmentId !== "todos" ||
      priority !== "todas" ||
      topicId !== "todos" ||
      staff !== null ||
      channel !== null ||
      fromDate !== null,
    hasActiveFilters:
      (filterFromLink && filter !== "todos") ||
      Boolean(search) ||
      departmentId !== "todos" ||
      priority !== "todas" ||
      topicId !== "todos" ||
      staff !== null ||
      channel !== null ||
      fromDate !== null ||
      includeHistory,
    clearFilters,
    clearCriteria: () => {
      clearFilters();
      chooseFilter("todos");
    },
  };
}

export type TicketListCriteria = ReturnType<typeof useTicketListCriteria>;
