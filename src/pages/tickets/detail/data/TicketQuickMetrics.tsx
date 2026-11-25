import { Clock, Pencil, Tag } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "../../../../components/ui/Avatar";
import { formatDateTime, formatSlaRemaining } from "../../../../lib/format";
import type { TicketDetailResponse } from "../../../../types/api";
import { PriorityCell, SlaCell } from "../../ticketCells";
import { ticketStatusDotClass } from "../ticketDetailModel";

type Sla = ReturnType<typeof formatSlaRemaining>;

interface TicketQuickMetricsProps {
  ticket: TicketDetailResponse;
  sla: Sla;
  /** Sin valor no se ofrece cambiar el responsable. */
  onAssign?: () => void;
}

/** Fila superior de la pestaña Datos: estado, prioridad, SLA y responsable en tarjetas compactas. */
export function TicketQuickMetrics({ ticket, sla, onAssign }: TicketQuickMetricsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
      <MetricCard label="Estado" indicator={<span className={`h-2 w-2 rounded-full ${ticketStatusDotClass(ticket)}`} />}>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="font-heading text-[15px] font-bold text-zinc-900 truncate">{ticket.status}</span>
          {ticket.pausedAt ? (
            <span className="truncate text-[11px] font-medium text-amber-600" title={`En pausa desde ${formatDateTime(ticket.pausedAt)}`}>
              En pausa
            </span>
          ) : ticket.verdictName ? (
            <span className="text-[11px] font-medium text-emerald-700 truncate" title={ticket.verdictName}>
              {ticket.verdictName}
            </span>
          ) : null}
        </div>
      </MetricCard>

      <MetricCard label="Prioridad" indicator={<Tag className="h-3.5 w-3.5 text-zinc-400" />}>
        <div className="mt-1 flex items-center justify-between">
          <PriorityCell priority={ticket.priority} />
          <span className="text-[10px] font-heading font-semibold uppercase tracking-wider text-zinc-400">
            {ticket.channel}
          </span>
        </div>
      </MetricCard>

      <MetricCard label="SLA Resolución" indicator={<Clock className="h-3.5 w-3.5 text-zinc-400" />}>
        <div className="mt-1 flex items-center justify-between">
          <SlaCell sla={sla} />
          {ticket.resolutionDueAt && (
            <span className="text-[11px] text-zinc-400 truncate tabular-nums">{formatDateTime(ticket.resolutionDueAt)}</span>
          )}
        </div>
      </MetricCard>

      <MetricCard
        label="Responsable"
        indicator={
          onAssign && (
            <button
              type="button"
              onClick={onAssign}
              title={ticket.assignedStaffId ? "Cambiar responsable" : "Asignar responsable"}
              className="text-zinc-400 hover:text-zinc-700 transition-colors p-0.5 rounded hover:bg-zinc-100 cursor-pointer"
            >
              <Pencil className="h-3 w-3" />
            </button>
          )
        }
      >
        <div className="mt-1 flex items-center gap-2">
          {ticket.assignedStaffName && ticket.assignedStaffId !== null ? (
            <>
              <Avatar name={ticket.assignedStaffName} seed={ticket.assignedStaffId} size={20} />
              <span className="font-heading text-[13.5px] font-bold text-zinc-900 truncate">{ticket.assignedStaffName}</span>
            </>
          ) : (
            <span className="font-heading text-[13.5px] font-bold text-amber-600 italic">Sin asignar</span>
          )}
        </div>
      </MetricCard>
    </div>
  );
}

function MetricCard({ label, indicator, children }: { label: string; indicator: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-card border border-zinc-200/80 bg-white p-3 shadow-2xs">
      <div className="flex items-center justify-between text-zinc-400">
        <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">{label}</span>
        {indicator}
      </div>
      {children}
    </div>
  );
}
