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

/** Tabla de asignaciones; las columnas cambian con la pestaña y la fila abre el ticket. */
export function AssignmentTable({ rows, view, done, dir, onToggleDir, linkState, onOpen }: AssignmentTableProps) {
  const withClient = view !== "tareas";
  const withPriority = view !== "tareas";
  const withTaskColumns = view === "tareas";
  // En portátil estrecho se retiran las columnas de contexto para que el título respire.
  const wide = "hidden xl:table-cell";

  return (
    <div className="plf-results-in">
      <DataTable tableClassName="min-w-[720px]">
        <thead>
          <HeadRow>
            <Th className="w-[34%] pl-4">{FIRST_COLUMN[view]}</Th>
            {withTaskColumns && <Th>Ticket</Th>}
            {withClient && <Th className="w-[18%]">Cliente</Th>}
            <Th className={wide}>Departamento</Th>
            {withPriority && <Th>Prioridad</Th>}
            {withTaskColumns && <Th className={wide}>Asignada por</Th>}
            <Th>Estado</Th>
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
                <Td className="w-[34%] max-w-0 py-2.5 pl-4">
                  <span className="flex items-center gap-2.5">
                    <KindMark kind={item.kind} />
                    <Link
                      to={path}
                      state={linkState}
                      onClick={(event) => event.stopPropagation()}
                      className="block min-w-0 rounded-edge outline-none focus-visible:ring-3 focus-visible:ring-brand-red/20"
                    >
                      <span className="flex items-center gap-1.5">
                        {item.isNew && <NewMark />}
                        <span
                          title={item.title}
                          className={`truncate text-[13px] text-ink hover:underline ${item.isNew ? "font-bold" : "font-medium"}`}
                        >
                          {item.title}
                        </span>
                      </span>
                      {!withTaskColumns && (
                        <span title={item.ticketSubject} className="block truncate text-[12px] tabular-nums text-brand-gray">
                          {item.kind === "ticket" ? item.ticketNumber : `Tarea de ${item.ticketNumber}`}
                          {` · Asignada el ${formatDayOfInstant(item.assignedAt)}`}
                        </span>
                      )}
                    </Link>
                  </span>
                </Td>
                {withTaskColumns && (
                  <Td>
                    <span className="block whitespace-nowrap font-mono text-[12px] font-medium text-ink">{item.ticketNumber}</span>
                    <span title={item.ticketSubject} className="block max-w-[160px] truncate text-[11.5px] text-faint xl:max-w-[220px]">
                      {item.ticketSubject}
                    </span>
                  </Td>
                )}
                {withClient && (
                  <Td className="w-[18%] max-w-0">
                    <span title={item.clientName ?? undefined} className="block truncate text-zinc-700">
                      {item.clientName ?? <span className="text-zinc-400">—</span>}
                    </span>
                  </Td>
                )}
                <Td className={`${wide} whitespace-nowrap text-zinc-700`}>{item.departmentName}</Td>
                {withPriority && (
                  <Td>
                    {item.priority ? <PriorityCell priority={item.priority} /> : <span className="text-zinc-400">—</span>}
                  </Td>
                )}
                {withTaskColumns && (
                  <Td className={`${wide} whitespace-nowrap text-zinc-700`}>{item.createdByName ?? "—"}</Td>
                )}
                <Td className="whitespace-nowrap">
                  <AssignmentStatusCell item={item} />
                </Td>
                <Td className="pr-4">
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
