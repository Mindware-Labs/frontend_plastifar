import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import type { TicketQuery } from "../../../types/api";
import type { TicketFilterOption } from "../TicketFilterDropdown";
import type { TicketOriginFilter } from "../ticketLegacy";
import { parseFilterKey, parseSortValue, type TicketFilterKey, type TicketSort } from "./ticketListModel";

/** Búsqueda, vista de estado, departamento, prioridad, motivo, orden y tamaño de página de la lista. */
export function useTicketListCriteria(origin: TicketOriginFilter, departmentOptions: TicketFilterOption[]) {
  const [searchParams, setSearchParams] = useSearchParams();
  const estadoParam = searchParams.get("estado");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<TicketFilterKey>(() => parseFilterKey(estadoParam) ?? "todos");
  const [departmentId, setDepartmentId] = useState<number | "todos">("todos");
  const [priority, setPriority] = useState<string>("todas");
  const [topicId, setTopicId] = useState<number | "todos">("todos");
  const [sort, setSort] = useState<TicketSort>({ key: "actividad", dir: "desc" });
  const [pageSize, setPageSize] = useState(9);
  const debouncedSearch = useDebouncedValue(search).trim();

  // `?estado=` llega del tablero: se aplica y se retira de la URL para que repetir el clic vuelva a aplicarlo.
  const [seenEstado, setSeenEstado] = useState(estadoParam);
  if (estadoParam !== seenEstado) {
    setSeenEstado(estadoParam);
    const view = parseFilterKey(estadoParam);
    if (view) setFilter(view);
  }
  useEffect(() => {
    if (estadoParam === null) return;
    const next = new URLSearchParams(searchParams);
    next.delete("estado");
    setSearchParams(next, { replace: true });
  }, [estadoParam, searchParams, setSearchParams]);

  // «Por vencer» ya no es vista aparte: mismo criterio que ordenar por SLA próximo a vencer.
  if (filter === "por-vencer") {
    setFilter("todos");
    setSort({ key: "sla", dir: "asc" });
  }

  // Un departamento que ya no está entre los que puede leer vuelve a «todos».
  if (departmentId !== "todos" && !departmentOptions.some((option) => Number(option.value) === departmentId)) {
    setDepartmentId("todos");
  }

  const queryCriteria: Omit<TicketQuery, "page"> = {
    pageSize,
    search: debouncedSearch || undefined,
    departmentId: departmentId === "todos" ? undefined : departmentId,
    priority: priority === "todas" ? undefined : priority,
    topicId: topicId === "todos" ? undefined : topicId,
    status: filter,
    origin,
    sort: sort.key,
    dir: sort.dir,
  };

  const clearFilters = () => {
    setSearch("");
    setDepartmentId("todos");
    setPriority("todas");
    setTopicId("todos");
  };

  return {
    search,
    setSearch,
    filter,
    setFilter,
    departmentId,
    setDepartmentId,
    priority,
    setPriority,
    topicId,
    setTopicId,
    pageSize,
    setPageSize,
    queryCriteria,
    sortValue: `${sort.key}:${sort.dir}`,
    changeSort: (value: string) => {
      const next = parseSortValue(value);
      if (next) setSort(next);
    },
    /** Hay búsqueda o algún filtro: una lista vacía es «sin coincidencias», no «sin tickets». */
    hasCriteria: Boolean(debouncedSearch) || filter !== "todos" || departmentId !== "todos" || priority !== "todas" || topicId !== "todos",
    hasActiveFilters: Boolean(search) || departmentId !== "todos" || priority !== "todas" || topicId !== "todos",
    clearFilters,
    clearCriteria: () => {
      clearFilters();
      setFilter("todos");
    },
  };
}

export type TicketListCriteria = ReturnType<typeof useTicketListCriteria>;
