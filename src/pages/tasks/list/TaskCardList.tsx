import { ListTodo } from "lucide-react";
import { ListEmptyState } from "../../../components/ui/ListEmptyState";
import { Pagination } from "../../../components/ui/Pagination";
import { TicketCardsSkeleton } from "../../../components/ui/Skeleton";
import type { TaskListItem, TaskListResponse } from "../../../types/tasks";
import { TaskCard } from "./TaskCard";

interface TaskCardListProps {
  rows: TaskListItem[];
  data: TaskListResponse | null;
  loading: boolean;
  /** Con error no se muestra el esqueleto: el aviso ya está sobre la lista. */
  hasError: boolean;
  pageSize: number;
  hasCriteria: boolean;
  onClearCriteria: () => void;
  /** El camino, no el nombre: dos departamentos pueden llamarse igual. */
  departmentPathById: ReadonlyMap<number, string>;
  selectedIds: ReadonlySet<number>;
  onToggleSelect: (id: number) => void;
  onOpen: (id: number) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

/** Lista de tareas en una columna de tarjetas, con su paginación táctil debajo; en teléfono sustituye a la tabla. */
export function TaskCardList({
  rows,
  data,
  loading,
  hasError,
  pageSize,
  hasCriteria,
  onClearCriteria,
  departmentPathById,
  selectedIds,
  onToggleSelect,
  onOpen,
  onPageChange,
  onPageSizeChange,
}: TaskCardListProps) {
  if (loading) {
    return hasError ? null : <TicketCardsSkeleton count={pageSize} compact label="Cargando tareas" />;
  }

  if (rows.length === 0) {
    return (
      <section className="overflow-hidden rounded-card border border-line bg-white shadow-card">
        <ListEmptyState
          icon={ListTodo}
          isFiltered={hasCriteria}
          filteredTitle="Ninguna tarea coincide con este filtro o búsqueda."
          onClearFilters={onClearCriteria}
          emptyTitle="Todavía no hay tareas."
          emptyDescription="Créalas con «Nueva tarea» o desde el detalle de un ticket."
        />
      </section>
    );
  }

  return (
    <div className="plf-results-in">
      <div className="grid grid-cols-1 gap-2.5">
        {rows.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            checked={selectedIds.has(task.id)}
            department={departmentPathById.get(task.departmentId) ?? task.departmentName}
            onToggleSelect={onToggleSelect}
            onOpen={onOpen}
          />
        ))}
      </div>

      {data && data.total > 0 && (
        <div className="mt-2">
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            totalPages={data.totalPages}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
            layout="compact"
            noun="tareas"
            nounSingular="tarea"
          />
        </div>
      )}
    </div>
  );
}
