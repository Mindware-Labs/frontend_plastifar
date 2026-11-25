import { ListTodo } from "lucide-react";
import { PhoneCardList } from "../../../components/phone-list/PhoneCardList";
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
  return (
    <PhoneCardList
      rows={rows}
      data={data}
      loading={loading}
      hasError={hasError}
      pageSize={pageSize}
      skeletonLabel="Cargando tareas"
      hasCriteria={hasCriteria}
      onClearCriteria={onClearCriteria}
      empty={{
        icon: ListTodo,
        filteredTitle: "Ninguna tarea coincide con este filtro o búsqueda.",
        emptyTitle: "Todavía no hay tareas.",
        emptyDescription: "Créalas con «Nueva tarea» o desde el detalle de un ticket.",
      }}
      noun="tareas"
      nounSingular="tarea"
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      renderCard={(task) => (
        <TaskCard
          key={task.id}
          task={task}
          checked={selectedIds.has(task.id)}
          department={departmentPathById.get(task.departmentId) ?? task.departmentName}
          onToggleSelect={onToggleSelect}
          onOpen={onOpen}
        />
      )}
    />
  );
}
