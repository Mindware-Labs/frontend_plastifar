import { Clock } from "lucide-react";
import type { ReactNode } from "react";
import { DetailCard } from "../../../../components/ui/DetailCard";
import { formatDateTime, formatSlaRemaining } from "../../../../lib/format";
import type { TicketDetailResponse } from "../../../../types/api";
import { SlaCell } from "../../ticketCells";

interface TicketSlaCardProps {
  ticket: TicketDetailResponse;
  sla: ReturnType<typeof formatSlaRemaining>;
}

/** Compromisos SLA e hitos de tiempo; las filas opcionales solo aparecen si el hito ocurrió. */
export function TicketSlaCard({ ticket, sla }: TicketSlaCardProps) {
  return (
    <DetailCard icon={Clock} title="SLA y Tiempos" aside={<SlaCell sla={sla} />}>
      <div className="px-4 py-1 divide-y divide-zinc-100 text-[12.5px]">
        <Row label="Compromiso resolución">
          <span className={`tabular-nums font-medium ${sla.tone === "overdue" ? "text-brand-red font-semibold" : "text-zinc-900"}`}>
            {ticket.resolutionDueAt ? formatDateTime(ticket.resolutionDueAt) : "Sin compromiso"}
          </span>
        </Row>

        <Row label="1.ª respuesta">
          {ticket.firstResponseAt ? (
            <span
              className="text-emerald-700 font-medium tabular-nums text-right truncate max-w-[60%]"
              title={`Lograda el ${formatDateTime(ticket.firstResponseAt)}`}
            >
              Lograda · {formatDateTime(ticket.firstResponseAt)}
            </span>
          ) : ticket.firstResponseDueAt ? (
            <span className="tabular-nums text-zinc-800 text-right truncate max-w-[60%]">
              Límite · {formatDateTime(ticket.firstResponseDueAt)}
            </span>
          ) : (
            <span className="text-zinc-400 font-normal">Pendiente</span>
          )}
        </Row>

        {ticket.pausedAt && (
          <Row label="En pausa desde">
            <span className="font-medium text-amber-700 tabular-nums">{formatDateTime(ticket.pausedAt)}</span>
          </Row>
        )}

        {ticket.pausedMinutes > 0 && (
          <Row label="Tiempo total pausado">
            <span className="tabular-nums text-zinc-800 font-medium">{ticket.pausedMinutes} min</span>
          </Row>
        )}

        {ticket.reopenedCount > 0 && (
          <Row label="Reaperturas">
            <span className="font-bold tabular-nums text-amber-700">{ticket.reopenedCount}</span>
          </Row>
        )}

        {ticket.resolvedAt && (
          <Row label="Resuelto">
            <span className="tabular-nums text-zinc-800 font-medium">{formatDateTime(ticket.resolvedAt)}</span>
          </Row>
        )}

        {ticket.verdictName && (
          <Row label="Veredicto">
            <span className="font-semibold text-emerald-800 truncate max-w-[60%]" title={ticket.verdictName}>
              {ticket.verdictName}
            </span>
          </Row>
        )}

        {ticket.closedAt && (
          <Row label="Cerrado definitivamente">
            <span className="tabular-nums text-zinc-800 font-medium">{formatDateTime(ticket.closedAt)}</span>
          </Row>
        )}

        <Row label="Última actividad">
          <span className="tabular-nums text-zinc-600 font-medium">{formatDateTime(ticket.lastActivityAt)}</span>
        </Row>
      </div>
    </DetailCard>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-zinc-500 font-medium">{label}</span>
      {children}
    </div>
  );
}
