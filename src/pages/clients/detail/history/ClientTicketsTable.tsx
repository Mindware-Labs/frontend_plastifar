import type { MouseEvent } from "react";
import { Link } from "react-router-dom";
import { DataTable, HeadRow, Row, Td, Th } from "../../../../components/ui/DataTable";
import { formatDateTime } from "../../../../lib/format";
import type { TicketListItemResponse } from "../../../../types/api";
import { PriorityCell, StatusCell } from "../../../tickets/ticketCells";
import { ticketDisplayCode } from "../clientDetailModel";

interface ClientTicketsTableProps {
  rows: TicketListItemResponse[];
  /** Clic en la fila: resumen lateral. */
  onOpenSummary: (ticketId: number) => void;
  /** Clic en número o asunto: ficha completa. */
  onOpenFullView: (event: MouseEvent, ticket: TicketListItemResponse) => void;
}

/** Tabla de tickets del cliente. */
export function ClientTicketsTable({ rows, onOpenSummary, onOpenFullView }: ClientTicketsTableProps) {
  return (
    <div className="plf-results-in">
      <DataTable>
        <thead>
          <HeadRow>
            <Th className="w-28">Número</Th>
            <Th>Asunto</Th>
            <Th className="w-28">Prioridad</Th>
            <Th className="w-32">Estado</Th>
            <Th>Departamento</Th>
            <Th>Asignado a</Th>
            <Th className="whitespace-nowrap text-right">Creado</Th>
          </HeadRow>
        </thead>

        <tbody>
          {rows.map((ticket) => (
            <Row key={ticket.id} className="cursor-pointer" onClick={() => onOpenSummary(ticket.id)}>
              <Td className="font-mono text-[12.5px] font-semibold text-ink tabular-nums">
                <Link
                  to={`/tickets/${ticket.id}`}
                  className="text-brand-red hover:underline"
                  onClick={(event) => onOpenFullView(event, ticket)}
                >
                  {ticketDisplayCode(ticket)}
                </Link>
              </Td>
              <Td className="text-[13px] text-ink font-medium">
                <Link
                  to={`/tickets/${ticket.id}`}
                  className="hover:text-brand-red transition-colors line-clamp-1"
                  onClick={(event) => onOpenFullView(event, ticket)}
                >
                  {ticket.subject}
                </Link>
                {ticket.topicName && <span className="text-[11px] text-faint block font-normal">{ticket.topicName}</span>}
              </Td>
              <Td>
                <PriorityCell priority={ticket.priority} />
              </Td>
              <Td>
                <StatusCell status={ticket.status} />
              </Td>
              <Td className="text-[12.5px] text-subtle">{ticket.departmentName ?? "—"}</Td>
              <Td className="text-[12.5px] text-subtle">
                {ticket.assignedStaffName ?? <span className="text-faint">Sin asignar</span>}
              </Td>
              <Td className="whitespace-nowrap text-[12px] text-subtle text-right tabular-nums">
                {formatDateTime(ticket.createdAt)}
              </Td>
            </Row>
          ))}
        </tbody>
      </DataTable>
    </div>
  );
}
