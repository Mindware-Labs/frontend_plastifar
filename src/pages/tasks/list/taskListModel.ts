import type { TaskQuery } from "../../../api/tasks";
import type { HeaderTagTone } from "../../../components/ui/HeaderTag";
import type { ListSortOption } from "../../../components/ui/ListSortMenu";
import type { TaskCounts } from "../../../types/tasks";

export type TaskChipKey = "todas" | "mias" | "porvencer" | "vencidas" | "sinticket";
export type TaskView = "activas" | "realizadas" | "canceladas";
export type TasksTab = TaskView | "plantillas";
export type TaskSortKey = "titulo" | "departamento" | "prioridad" | "estado" | "limite" | "fecha" | "actividad";

/** Recortes que no son un estado: responsable, plazo y vínculo con ticket. */
const TASK_SCOPES: { value: TaskChipKey; label: string; countKey: keyof TaskCounts; openOnly: boolean }[] = [
  { value: "todas", label: "Todas las tareas", countKey: "all", openOnly: false },
  { value: "mias", label: "Mías", countKey: "mine", openOnly: false },
  { value: "porvencer", label: "Por vencer", countKey: "dueSoon", openOnly: true },
  { value: "vencidas", label: "Vencidas", countKey: "overdue", openOnly: true },
  { value: "sinticket", label: "Sin ticket", countKey: "withoutTicket", openOnly: true },
];

/** Opciones del selector con su cantidad; las de plazo y ticket solo aplican a las activas. */
export function taskScopeOptions(view: TaskView, counts: TaskCounts | undefined): { value: TaskChipKey; label: string }[] {
  return TASK_SCOPES.filter((scope) => view === "activas" || !scope.openOnly).map(({ value, label, countKey }) => ({
    value,
    label: value !== "todas" && counts ? `${label} (${counts[countKey]})` : label,
  }));
}

/** Etiquetas de las vistas; la cifra aparece cuando llegan los conteos. */
export function taskViewTags(counts: TaskCounts | undefined): {
  key: TasksTab;
  label: string;
  count?: number;
  tone: HeaderTagTone;
  dot?: boolean;
  title: string;
}[] {
  const active = counts && counts.pending + counts.inProgress;
  return [
    { key: "activas", label: active === 1 ? "activa" : "activas", count: active, tone: "neutral", title: "Tareas pendientes y en progreso" },
    { key: "realizadas", label: counts?.completed === 1 ? "realizada" : "realizadas", count: counts?.completed, tone: "emerald", dot: true, title: "Tareas completadas" },
    { key: "canceladas", label: counts?.cancelled === 1 ? "cancelada" : "canceladas", count: counts?.cancelled, tone: "neutral", dot: true, title: "Tareas canceladas" },
    { key: "plantillas", label: "plantillas", tone: "blue", title: "Plantillas de tareas" },
  ];
}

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
  view: TaskView;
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
    view: filters.view,
    search: debouncedSearch || undefined,
    chip: filters.chip === "todas" ? undefined : filters.chip,
    departmentId: filters.departmentId === "todos" ? undefined : Number(filters.departmentId),
    priority: filters.priority === "todos" ? undefined : filters.priority,
    status: filters.status === "todos" ? undefined : filters.status,
    sort: filters.sort.key,
    dir: filters.sort.dir,
  };
}

/** Filtros de la barra activos (departamento, prioridad, estado y recorte). */
export function taskNarrowCount(
  filters: Pick<TaskFilters, "departmentId" | "priority" | "status"> & { chip?: TaskChipKey },
): number {
  return (
    (filters.departmentId !== "todos" ? 1 : 0) +
    (filters.priority !== "todos" ? 1 : 0) +
    (filters.status !== "todos" ? 1 : 0) +
    (filters.chip && filters.chip !== "todas" ? 1 : 0)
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

/** Día de alta para la lista: el año solo aparece si no es el actual. */
export function formatCreatedShort(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  if (isNaN(date.getTime())) return "—";
  const day = `${date.getDate()} ${date.toLocaleDateString("es-DO", { month: "short" }).replace(".", "")}`;
  return date.getFullYear() === now.getFullYear() ? day : `${day} ${date.getFullYear()}`;
}

/** Versión corta para la tabla: sin el año en curso; con otro año se omite la hora para que quepa. */
export function formatDueShort(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  if (isNaN(date.getTime())) return "—";
  const sameYear = date.getFullYear() === now.getFullYear();
  const day = `${date.getDate()} ${date.toLocaleDateString("es-DO", { month: "short" }).replace(".", "")}`;
  if (!sameYear) return `${day} ${date.getFullYear()}`;
  const hasTime = !value.includes("T00:00:00") && !value.includes("T23:59:59");
  if (!hasTime) return day;
  return `${day}, ${date.toLocaleTimeString("es-DO", { hour: "numeric", minute: "2-digit", hour12: true })}`;
}
