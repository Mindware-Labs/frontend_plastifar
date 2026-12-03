import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

/**
 * Navegación desde el tablero hacia la lista que produce cada cifra.
 *
 * Solo es pulsable lo que la lista puede mostrar tal cual. `estado` usa las claves de
 * `TicketFilterKey`, y `origen=todos` va siempre porque el tablero cuenta también el histórico.
 */
export type DashboardFilter =
  | { kind: "estado"; value: string; label: string }
  /** Los tickets de una persona en una vista (por defecto `vivos`: su cola). */
  | { kind: "responsable"; value: string; name: string; label: string; estado?: string }
  /** Los tickets creados por un canal desde `from` (AAAA-MM-DD): la misma ventana que cuenta la tarjeta. */
  | { kind: "canal"; value: string; from: string; label: string };

/** A dónde lleva cada filtro. */
export function pathFor(filter: DashboardFilter): string {
  const params = new URLSearchParams({ origen: "todos" });
  if (filter.kind === "estado") {
    params.set("estado", filter.value);
  } else if (filter.kind === "responsable") {
    params.set("responsable", filter.value);
    params.set("estado", filter.estado ?? "vivos");
  } else {
    params.set("canal", filter.value);
    params.set("desde", filter.from);
  }
  return `/tickets?${params}`;
}

/** Navega al destino de un filtro del tablero; el nombre del responsable viaja en el estado, no en la URL. */
export function useApplyFilter() {
  const navigate = useNavigate();
  return useCallback(
    (filter: DashboardFilter) =>
      navigate(pathFor(filter), {
        state: filter.kind === "responsable" ? { responsableNombre: filter.name } : undefined,
      }),
    [navigate],
  );
}
