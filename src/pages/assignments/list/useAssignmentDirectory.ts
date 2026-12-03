import { useEffect } from "react";
import { assignmentsApi, type AssignmentQuery } from "../../../api/assignments";
import { useEmailCounts } from "../../../context/useEmailCounts";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { usePagedList } from "../../../hooks/usePagedList";
import { useUrlNumber, useUrlState } from "../../../hooks/useUrlState";
import type { MyAssignmentsResponse } from "../../../types/assignments";
import {
  ASSIGNMENT_PAGE_SIZES,
  ASSIGNMENT_STATES,
  ASSIGNMENT_VIEWS,
  defaultDir,
  nextDir,
  type AssignmentState,
} from "./assignmentListModel";

/** Lo asignado a mí, paginado; pestaña, estado, búsqueda, orden y página viven en la URL para volver a ellos. */
export function useAssignmentDirectory() {
  const [view, setView] = useUrlState("vista", "todos", ASSIGNMENT_VIEWS);
  const [state, setState] = useUrlState("estado", "pendientes", ASSIGNMENT_STATES);
  const [search, setSearch] = useUrlState("q", "");
  const [pageSize, setPageSize] = useUrlNumber("tam", 10, ASSIGNMENT_PAGE_SIZES);
  const [chosenDir, setChosenDir] = useUrlState<"" | "asc" | "desc">("orden", "", ["asc", "desc"]);
  const [urlPage, setUrlPage] = useUrlNumber("pagina", 1);
  const debouncedSearch = useDebouncedValue(search).trim();
  const dir = chosenDir || defaultDir(state);
  const { onNotification } = useEmailCounts();

  const { data, isStale, error, page, setPage, refresh } = usePagedList<AssignmentQuery, MyAssignmentsResponse>({
    queryKey: ["assignments", "mine"],
    fetch: assignmentsApi.mine,
    criteria: { view, state, search: debouncedSearch || undefined, dir: dir ?? undefined, pageSize },
    fallbackError: "No se pudieron cargar tus asignaciones. Vuelve a intentarlo.",
    initialPage: urlPage,
  });

  useEffect(() => setUrlPage(page), [page, setUrlPage]);

  // Se relee cada minuto: lo nuevo aparece y lo que vence cambia de color.
  useEffect(() => {
    const timer = setInterval(refresh, 60_000);
    return () => clearInterval(timer);
  }, [refresh]);

  // Una asignación nueva entra a la lista sin esperar al minuto.
  useEffect(() => onNotification(() => refresh()), [onNotification, refresh]);

  const listLoading = data === null || isStale;

  return {
    view,
    setView,
    state,
    selectState: (next: AssignmentState) => {
      setState(next);
      setChosenDir("");
    },
    search,
    setSearch,
    pageSize,
    setPageSize,
    dir,
    toggleDir: () => setChosenDir(nextDir(state, dir)),
    data,
    error,
    page,
    setPage,
    refresh,
    listLoading,
    rows: isStale ? [] : (data?.items ?? []),
    counts: data?.counts,
    searching: debouncedSearch.length > 0,
  };
}

export type AssignmentDirectory = ReturnType<typeof useAssignmentDirectory>;
