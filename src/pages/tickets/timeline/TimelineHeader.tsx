import { ArrowDown, ArrowUp, Check, Clock, Copy } from "lucide-react";
import { useState } from "react";
import { copyText } from "../../../lib/clipboard";
import type { TicketDetailResponse } from "../../../types/api";
import { PriorityCell, StatusCell } from "../ticketCells";
import type { TimelineSortOrder } from "./timelineModel";

interface TimelineHeaderProps {
  titleId: string;
  ticket: Pick<TicketDetailResponse, "number" | "status" | "priority">;
  total: number;
  internalNotes: number;
}

/** Título con el número del ticket (copiable), estado, prioridad y totales del historial. */
export function TimelineHeader({ titleId, ticket, total, internalNotes }: TimelineHeaderProps) {
  const [copiedNumber, setCopiedNumber] = useState(false);

  const copyTicketNumber = () => {
    if (!ticket.number) return;
    void copyText(ticket.number).then((done) => {
      if (!done) return;
      setCopiedNumber(true);
      setTimeout(() => setCopiedNumber(false), 1600);
    });
  };

  return (
    <>
      <p className="font-heading text-[11px] font-medium text-zinc-400">Tickets · Auditoría y cronología</p>
      <div className="flex items-center gap-2">
        <h2 id={titleId} className="font-heading text-[18px] font-bold tracking-[-0.01em] text-ink">
          Historial de actividad
        </h2>
        <button
          type="button"
          onClick={copyTicketNumber}
          className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[11px] font-bold text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 transition-colors"
          title="Copiar número de ticket"
        >
          <span>{ticket.number}</span>
          {copiedNumber ? <Check className="size-3 text-emerald-600" /> : <Copy className="size-3 text-zinc-400" />}
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[12px] text-zinc-500">
        <StatusCell status={ticket.status} />
        <PriorityCell priority={ticket.priority} />
        <span aria-hidden className="text-zinc-300">
          ·
        </span>
        <span className="tabular-nums font-heading text-[11.5px] font-semibold text-zinc-600">
          {total} {total === 1 ? "registro total" : "registros totales"}
        </span>
        {internalNotes > 0 && (
          <>
            <span aria-hidden className="text-zinc-300">
              ·
            </span>
            <span className="tabular-nums font-heading text-[11.5px] font-semibold text-amber-700">
              {internalNotes} {internalNotes === 1 ? "nota interna" : "notas internas"}
            </span>
          </>
        )}
      </div>
    </>
  );
}

/** Explica el orden actual y lo invierte. */
export function TimelineSortBar({ sortOrder, onToggle }: { sortOrder: TimelineSortOrder; onToggle: () => void }) {
  const ascending = sortOrder === "asc";
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line bg-white px-4 py-2 sm:px-6">
      <div className="flex min-w-0 items-center gap-1.5 text-[11.5px] font-medium text-zinc-500">
        <Clock className="size-3.5 shrink-0 text-zinc-400" />
        <span>
          {ascending ? (
            <>
              <strong className="text-zinc-800">Cronológico</strong>
              <span className="max-sm:hidden">: Del origen al evento más reciente</span>
            </>
          ) : (
            <>
              <strong className="text-zinc-800">Inverso</strong>
              <span className="max-sm:hidden">: Del evento más reciente al origen</span>
            </>
          )}
        </span>
      </div>

      <button
        type="button"
        onClick={onToggle}
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-zinc-700 shadow-2xs hover:border-zinc-300 hover:bg-zinc-50 active:scale-95 transition-all cursor-pointer"
        title={ascending ? "Cambiar a más recientes primero" : "Cambiar a qué pasó primero"}
      >
        {ascending ? (
          <>
            <ArrowDown className="size-3 text-brand-red" />
            <span className="sm:hidden">Más recientes primero</span>
            <span className="max-sm:hidden">Ver más recientes primero</span>
          </>
        ) : (
          <>
            <ArrowUp className="size-3 text-brand-red" />
            <span className="sm:hidden">Qué pasó primero (#1)</span>
            <span className="max-sm:hidden">Ver qué pasó primero (#1)</span>
          </>
        )}
      </button>
    </div>
  );
}
