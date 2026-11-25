import type { TaskQuery } from "../../../api/tasks";
import type { HeaderTagTone } from "../../../components/ui/HeaderTag";
import type { ListSortOption } from "../../../components/ui/ListSortMenu";
import type { TaskCounts } from "../../../types/tasks";

export type TaskChipKey = "todas" | "mias" | "pendientes" | "enprogreso" | "completadas" | "vencidas";
export type TaskSortKey = "titulo" | "departamento" | "prioridad" | "estado" | "limite" | "fecha" | "actividad";

export const TASK_CHIPS: {
  key: TaskChipKey;
  countKey: keyof TaskCounts;
  singular: string;
  plural: string;
  tone: HeaderTagTone;
  dot?: boolean;
  title: string;
}[] = [
  { key: "todas", countKey: "all", singular: "tarea", plural: "tareas", tone: "neutral", title: "Mostrar todas las tareas" },
  { key: "mias", countKey: "mine", singular: "mías", plural: "mías", tone: "blue", title: "Tareas asignadas a mí" },
  { key: "pendientes", countKey: "pending", singular: "pendientes", plural: "pendientes", tone: "neutral", dot: true, title: "Filtrar por pendientes" },
  { key: "enprogreso", countKey: "inProgress", singular: "en progreso", plural: "en progreso", tone: "amber", dot: true, title: "Filtrar por en progreso" },
  { key: "completadas", countKey: "completed", singular: "completadas", plural: "completadas", tone: "emerald", dot: true, title: "Filtrar por completadas" },
  { key: "vencidas", countKey: "overdue", singular: "vencidas", plural: "vencidas", tone: "red", dot: true, title: "Tareas abiertas con fecha límite pasada" },
];

export const TASK_SORT_OPTIONS: ListSortOption[] = [
  { value: "actividad:desc", label: "Actividad reciente" },
  { value: "actividad:asc", label: "Actividad más antigua" },
  { value: "limite:asc", label: "Fecha límite próxima" },
  { value: "prioridad:desc", label: "Mayor prioridad" },
  { value: "titulo:asc", label: "Título (A–Z)" },
  { value: "fecha:desc", label: "Creación reciente" },
];

/** Orden con el que arranca la lista; el panel de filtros lo cuenta como activo si cambia. */
export const DEFAULT_TASK_SORT_VALUE = "actividad:desc";

/** Tamaños de página que ofrece el panel de filtros del teléfono. */
export const TASK_PAGE_SIZES = [10, 25, 50];

export interface TaskFilters {
  search: string;
  departmentId: string;
  priority: string;
  status: string;
  chip: TaskChipKey;
  pageSize: number;
  sort: { key: TaskSortKey; dir: "asc" | "desc" };
}

export function taskCriteria(filters: TaskFilters, debouncedSearch: string): Omit<TaskQuery, "page"> {
  return {
    pageSize: filters.pageSize,
    search: debouncedSearch || undefined,
    chip: filters.chip === "todas" ? undefined : filters.chip,
    departmentId: filters.departmentId === "todos" ? undefined : Number(filters.departmentId),
    priority: filters.priority === "todos" ? undefined : filters.priority,
    status: filters.status === "todos" ? undefined : filters.status,
    sort: filters.sort.key,
    dir: filters.sort.dir,
  };
}

/** Filtros de la barra activos (departamento, prioridad y estado). */
export function taskNarrowCount(filters: Pick<TaskFilters, "departmentId" | "priority" | "status">): number {
  return (
    (filters.departmentId !== "todos" ? 1 : 0) + (filters.priority !== "todos" ? 1 : 0) + (filters.status !== "todos" ? 1 : 0)
  );
}

/** «clave:dirección» del menú de orden; null si no es válido. */
export function parseTaskSort(value: string): { key: TaskSortKey; dir: "asc" | "desc" } | null {
  const [key, dir] = value.split(":");
  if (key && (dir === "asc" || dir === "desc")) return { key: key as TaskSortKey, dir };
  return null;
}

/** Las fechas que vencen a medianoche o al cierre del día se muestran sin hora. */
export function formatDue(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "—";
  const hasTime = !value.includes("T00:00:00") && !value.includes("T23:59:59");
  return hasTime
    ? date.toLocaleString("es-DO", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
    : date.toLocaleDateString("es-DO", { day: "2-digit", month: "short", year: "numeric" });
}
