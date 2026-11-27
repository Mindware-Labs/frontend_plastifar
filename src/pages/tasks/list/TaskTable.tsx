import { Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { TaskSlaBadge } from "../../../components/app/TaskSlaBadge";
import { Avatar } from "../../../components/ui/Avatar";
import { DataTable, HeadRow, Row, Td, Th, type SortDir } from "../../../components/ui/DataTable";
import { SelectBox } from "../../../components/ui/SelectBox";
import { taskHref } from "../../../lib/taskLinks";
import type { TaskListItem } from "../../../types/tasks";
import { PriorityCell } from "../../tickets/ticketCells";
import { TaskStatusCell } from "../taskCells";
import { formatDue, formatDueShort, type TaskSortKey } from "./taskListModel";

/** Anchos fijos en porcentaje: cada fila cabe en una línea y lo que no entra se recorta con su texto al pasar el cursor. */
const COLUMNS = ["w-10", "w-[19%]", "w-[9%]", "w-[12%]", "w-[13%]", "w-[8%]", "w-[10%]", "w-[13%]", "w-[16%]"];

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

/** Un clic normal pasa por `onOpen`; con Ctrl, Cmd o Mayús el enlace se abre aparte como siempre. */
function openFromLink(event: React.MouseEvent, open: () => void) {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  open();
}

/** Tabla de tareas de una línea por fila; la fila abre la tarea en su ticket o, sin él, su ficha. */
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
      <DataTable fixed tableClassName="min-w-[1180px]">
        <colgroup>
          {COLUMNS.map((width, index) => (
            <col key={index} className={width} />
          ))}
        </colgroup>
        <thead>
          <HeadRow>
            <Th className="px-2 text-center">
              <SelectBox
                checked={pageState}
                label={pageState === true ? "Quitar selección de la página" : "Seleccionar toda la página"}
                onToggle={onTogglePage}
              />
            </Th>
            <Th sort={sortOf("titulo")}>Tarea</Th>
            <Th>Ticket</Th>
            <Th>Asignado</Th>
            <Th sort={sortOf("departamento")}>Departamento</Th>
            <Th sort={sortOf("prioridad")}>Prioridad</Th>
            <Th sort={sortOf("estado")}>Estado</Th>
            <Th>Cliente</Th>
            <Th sort={sortOf("limite")}>Vencimiento</Th>
          </HeadRow>
        </thead>
        <tbody>
          {rows.map((task) => {
            const isChecked = selectedIds.has(task.id);
            const department = departmentPathById.get(task.departmentId) ?? task.departmentName;
            return (
              <Row
                key={task.id}
                onClick={() => onOpen(task.id)}
                className={`h-12 cursor-pointer ${isChecked ? "bg-brand-red/[0.03]" : ""}`}
              >
                <Td className="px-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <SelectBox
                    checked={isChecked}
                    label={`Seleccionar tarea ${task.number}`}
                    onToggle={() => onToggleSelect(task.id)}
                  />
                </Td>
                <Td onClick={(e) => e.stopPropagation()}>
                  <Link
                    to={taskHref(task)}
                    onClick={(e) => openFromLink(e, () => onOpen(task.id))}
                    title={`${task.number} · ${task.title}`}
                    className="flex min-w-0 items-center gap-2 rounded-edge outline-none focus-visible:ring-3 focus-visible:ring-brand-red/20"
                  >
                    <span className="shrink-0 text-[12px] tabular-nums text-brand-gray">{task.number}</span>
                    <span className="truncate text-[13px] font-medium text-ink hover:underline">{task.title}</span>
                    {task.origin === "Correo" && (
                      <Mail aria-label="Creada desde un correo" className="size-3.5 shrink-0 text-faint" />
                    )}
                  </Link>
                </Td>
                <Td className="truncate" onClick={(e) => e.stopPropagation()}>
                  {task.ticketId != null && task.ticketNumber ? (
                    <Link
                      to={taskHref(task)}
                      onClick={(e) => openFromLink(e, () => onOpen(task.id))}
                      className="whitespace-nowrap text-[12.5px] font-medium tabular-nums text-ink hover:underline"
                    >
                      {task.ticketNumber}
                    </Link>
                  ) : (
                    <span className="whitespace-nowrap text-[12.5px] text-zinc-400">Sin ticket</span>
                  )}
                </Td>
                <Td>
                  {task.assignedStaffName ? (
                    <span className="flex min-w-0 items-center gap-2" title={task.assignedStaffName}>
                      <Avatar name={task.assignedStaffName} seed={task.assignedStaffId ?? task.id} size={22} />
                      <span className="truncate text-[12.5px] font-medium text-zinc-800">{task.assignedStaffName}</span>
                    </span>
                  ) : (
                    <span className="whitespace-nowrap text-[12.5px] text-zinc-400">Sin asignar</span>
                  )}
                </Td>
                <Td className="truncate text-zinc-700" title={department}>
                  {department}
                </Td>
                <Td className="truncate">
                  <PriorityCell priority={task.priority} />
                </Td>
                <Td className="whitespace-nowrap">
                  <TaskStatusCell status={task.status} />
                </Td>
                <Td className="truncate text-zinc-700" title={task.clientName ?? undefined}>
                  {task.clientName ?? "—"}
                </Td>
                <Td>
                  <span
                    className="flex min-w-0 items-center gap-2"
                    title={task.dueDate ? `Fecha límite: ${formatDue(task.dueDate)}` : "Sin fecha límite"}
                  >
                    <TaskSlaBadge {...task} />
                    {task.dueDate && (
                      <span
                        className={`truncate text-[12.5px] tabular-nums ${task.isOverdue ? "font-medium text-red-700" : "text-zinc-600"}`}
                      >
                        {formatDueShort(task.dueDate)}
                      </span>
                    )}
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
