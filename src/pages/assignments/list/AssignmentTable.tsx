import { Link } from "react-router-dom";
import { DataTable, HeadRow, Row, Td, Th, type SortDir } from "../../../components/ui/DataTable";
import type { AssignmentItem } from "../../../types/assignments";
import { PriorityCell } from "../../tickets/ticketCells";
import { formatDayOfInstant } from "../../../lib/dates";
import { assignmentPath, type AssignmentView } from "./assignmentListModel";
import { AssignmentDate, AssignmentStatusCell, KindMark, NewMark } from "./assignmentCells";

interface AssignmentTableProps {
  rows: AssignmentItem[];
  view: AssignmentView;
  done: boolean;
  /** null: manda la asignación reciente y la columna de fecha no está activa. */
  dir: SortDir | null;
  onToggleDir: () => void;
  /** Viaja con cada enlace para que la ficha sepa volver a esta vista. */
  linkState: unknown;
  onOpen: (path: string) => void;
}

const FIRST_COLUMN: Record<AssignmentView, string> = { todos: "Asignación", tickets: "Ticket", tareas: "Tarea" };

/** Tabla de asignaciones, una línea por fila; las columnas cambian con la pestaña y la fila abre el ticket. */
export function AssignmentTable({ rows, view, done, dir, onToggleDir, linkState, onOpen }: AssignmentTableProps) {
  const withClient = view !== "tareas";
  const withPriority = view !== "tareas";
  const withAssigner = view === "tareas";
  // En pantallas estrechas se retiran las columnas de contexto para que el título respire.
  const wide = "hidden xl:table-cell";
  const widest = "hidden 2xl:table-cell";
  const date = "whitespace-nowrap tabular-nums text-zinc-600";

  return (
    <div className="plf-results-in">
      <DataTable tableClassName="min-w-[960px]">
        <thead>
          <HeadRow>
            <Th className="w-[30%] pl-4">{FIRST_COLUMN[view]}</Th>
            <Th>{view === "tickets" ? "Número" : "Ticket"}</Th>
            {withClient && <Th className="w-[18%]">Cliente</Th>}
            <Th className={wide}>Departamento</Th>
            {withPriority && <Th>Prioridad</Th>}
            {withAssigner && <Th className={wide}>Asignada por</Th>}
            <Th>Estado</Th>
            <Th>{view === "tickets" ? "Creado" : "Creada"}</Th>
            <Th className={widest}>{view === "tickets" ? "Asignado" : "Asignada"}</Th>
            <Th sort={{ dir, onToggle: onToggleDir }} className="pr-4">
              {done ? "Terminada" : "Fecha límite"}
            </Th>
          </HeadRow>
        </thead>
        <tbody>
          {rows.map((item) => {
            const path = assignmentPath(item);
            return (
              <Row key={`${item.kind}-${item.id}`} onClick={() => onOpen(path)} className="cursor-pointer">
                <Td className="w-[30%] max-w-0 py-2.5 pl-4">
                  <span className="flex items-center gap-2.5">
                    <KindMark kind={item.kind} />
                    {item.isNew && <NewMark />}
                    <Link
                      to={path}
                      state={linkState}
                      onClick={(event) => event.stopPropagation()}
                      title={item.title}
                      className={`block min-w-0 truncate rounded-edge text-[13px] text-ink outline-none hover:underline focus-visible:ring-3 focus-visible:ring-brand-red/20 ${item.isNew ? "font-bold" : "font-medium"}`}
                    >
                      {item.title}
                    </Link>
                  </span>
                </Td>
                <Td className="whitespace-nowrap font-mono text-[12px] font-medium text-ink">
                  <span title={item.ticketSubject}>{item.ticketNumber}</span>
                </Td>
                {withClient && (
                  <Td className="w-[18%] max-w-0">
                    <span title={item.clientName ?? undefined} className="block truncate text-zinc-700">
                      {item.clientName ?? <span className="text-zinc-400">—</span>}
                    </span>
                  </Td>
                )}
                <Td className={`${wide} whitespace-nowrap text-zinc-700`}>
                  <span title={item.departmentName} className="block max-w-[180px] truncate">
                    {item.departmentName}
                  </span>
                </Td>
                {withPriority && (
                  <Td className="whitespace-nowrap">
                    {item.priority ? <PriorityCell priority={item.priority} /> : <span className="text-zinc-400">—</span>}
                  </Td>
                )}
                {withAssigner && (
                  <Td className={`${wide} whitespace-nowrap text-zinc-700`}>{item.createdByName ?? "—"}</Td>
                )}
                <Td className="whitespace-nowrap">
                  <AssignmentStatusCell item={item} />
                </Td>
                <Td className={date}>{formatDayOfInstant(item.createdAt)}</Td>
                <Td className={`${widest} ${date}`}>{formatDayOfInstant(item.assignedAt)}</Td>
                <Td className="whitespace-nowrap pr-4">
                  <AssignmentDate item={item} done={done} inline />
                </Td>
              </Row>
            );
          })}
        </tbody>
      </DataTable>
    </div>
  );
}
