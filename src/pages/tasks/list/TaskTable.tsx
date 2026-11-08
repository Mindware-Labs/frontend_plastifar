import { Link } from "react-router-dom";
import { Avatar } from "../../../components/ui/Avatar";
import { DataTable, HeadRow, Row, Td, Th, type SortDir } from "../../../components/ui/DataTable";
import { SelectBox } from "../../../components/ui/SelectBox";
import { formatDateTime } from "../../../lib/format";
import type { TaskListItem } from "../../../types/tasks";
import { PriorityCell } from "../../tickets/ticketCells";
import { TaskStatusCell } from "../taskCells";
import { formatDue, type TaskSortKey } from "./taskListModel";

interface TaskTableProps {
  rows: TaskListItem[];
  sortOf: (key: TaskSortKey) => { dir: SortDir | null; onToggle: () => void };
  /** El camino, no el nombre: dos departamentos pueden llamarse igual. */
  departmentPathById: Map<number, string>;
  pageState: boolean | "mixed";
  onTogglePage: () => void;
  selectedIds: ReadonlySet<number>;
  onToggleSelect: (id: number) => void;
  onOpen: (id: number) => void;
}

/** Tabla de tareas; la fila abre la ficha. */
export function TaskTable({
  rows,
  sortOf,
  departmentPathById,
  pageState,
  onTogglePage,
  selectedIds,
  onToggleSelect,
  onOpen,
}: TaskTableProps) {
  return (
    <div className="plf-results-in">
      <DataTable>
        <thead>
          <HeadRow>
            <Th className="w-9 px-2 text-center">
              <SelectBox
                checked={pageState}
                label={pageState === true ? "Quitar selección de la página" : "Seleccionar toda la página"}
                onToggle={onTogglePage}
              />
            </Th>
            <Th sort={sortOf("titulo")}>Tarea</Th>
            <Th>Asignado</Th>
            <Th sort={sortOf("departamento")}>Departamento</Th>
            <Th sort={sortOf("prioridad")}>Prioridad</Th>
            <Th sort={sortOf("estado")}>Estado</Th>
            <Th>Cliente</Th>
            <Th sort={sortOf("limite")}>Fecha límite</Th>
            <Th>Canal</Th>
          </HeadRow>
        </thead>
        <tbody>
          {rows.map((task) => {
            const isChecked = selectedIds.has(task.id);
            return (
              <Row
                key={task.id}
                onClick={() => onOpen(task.id)}
                className={`cursor-pointer ${isChecked ? "bg-brand-red/[0.03]" : ""}`}
              >
                <Td className="w-9 px-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <SelectBox
                    checked={isChecked}
                    label={`Seleccionar tarea ${task.number}`}
                    onToggle={() => onToggleSelect(task.id)}
                  />
                </Td>
                <Td>
                  <Link
                    to={`/tareas/${task.id}`}
                    className="block min-w-0 rounded-edge outline-none focus-visible:ring-3 focus-visible:ring-brand-red/20"
                  >
                    <span className="block text-[13px] font-medium text-ink hover:underline">{task.title}</span>
                    <span className="text-[12px] tabular-nums text-brand-gray">{task.number}</span>
                  </Link>
                </Td>
                <Td>
                  {task.assignedStaffName ? (
                    <span className="inline-flex items-center gap-2">
                      <Avatar name={task.assignedStaffName} seed={task.assignedStaffId ?? task.id} size={22} />
                      <span className="whitespace-nowrap text-[12.5px] text-zinc-800">{task.assignedStaffName}</span>
                    </span>
                  ) : (
                    <span className="text-[12.5px] text-zinc-400">Sin asignar</span>
                  )}
                </Td>
                <Td>
                  <span className="text-[12.5px] text-zinc-700">
                    {departmentPathById.get(task.departmentId) ?? task.departmentName}
                  </span>
                </Td>
                <Td>
                  <PriorityCell priority={task.priority} />
                </Td>
                <Td>
                  <TaskStatusCell status={task.status} />
                </Td>
                <Td>
                  <span className="text-[12.5px] text-zinc-700">{task.clientName ?? "—"}</span>
                </Td>
                <Td>
                  <span
                    className={`text-[12.5px] tabular-nums ${task.isOverdue ? "font-medium text-red-700" : "text-zinc-600"}`}
                  >
                    {formatDue(task.dueDate)}
                  </span>
                  {task.isOverdue && <span className="ml-1.5 text-[11px] font-medium text-red-700">Vencida</span>}
                </Td>
                <Td>
                  <span className="text-[12.5px] text-zinc-600" title={formatDateTime(task.createdAt)}>
                    {task.origin === "Correo" ? "Correo" : "Manual"}
                  </span>
                </Td>
              </Row>
            );
          })}
        </tbody>
      </DataTable>
    </div>
  );
}
