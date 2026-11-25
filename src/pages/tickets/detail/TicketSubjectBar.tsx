import type { ReactNode } from "react";
import { MODULE_HEADER_TITLE_GUTTER_CLASS } from "../../../components/app/ModuleHeader";
import { formatDateTime } from "../../../lib/format";
import type { TicketDetailResponse } from "../../../types/api";

interface TicketSubjectBarProps {
  ticket: Pick<TicketDetailResponse, "subject" | "createdAt" | "createdByStaffName" | "requesterName" | "channel">;
  hidden: boolean;
  /** Animación de reaparición tras cerrar el compositor de respuesta. */
  reveal: boolean;
  /** Insignias de estado que en teléfonos no caben en la cabecera. */
  badges?: ReactNode;
}

/** Asunto alineado con el código PLT-… del ModuleHeader, y quién lo creó y por qué canal. */
export function TicketSubjectBar({ ticket, hidden, reveal, badges }: TicketSubjectBarProps) {
  return (
    <div className={hidden ? "hidden" : `pt-2 pr-3 lg:pr-4 max-sm:pr-0 ${reveal ? "animate-plf-receipt-in" : ""}`}>
      {badges && <div className="mb-2 sm:hidden">{badges}</div>}
      <div className="flex flex-wrap items-center justify-between gap-3 max-sm:gap-y-1">
        <div className={`min-w-0 max-w-full lg:max-w-2xl ${MODULE_HEADER_TITLE_GUTTER_CLASS} max-sm:pl-0`}>
          <h1
            className="font-heading text-[18px] sm:text-[20px] font-bold leading-snug tracking-[-0.02em] text-ink truncate max-sm:line-clamp-2 max-sm:whitespace-normal max-sm:break-words"
            title={ticket.subject}
          >
            {ticket.subject}
          </h1>
        </div>

        <p className="flex shrink-0 flex-wrap items-center gap-x-1.5 text-[12px] text-zinc-500 max-sm:shrink">
          <span className="max-sm:hidden">Creado el {formatDateTime(ticket.createdAt)} por</span>
          <span className="sm:hidden">{formatDateTime(ticket.createdAt)}</span>
          <span aria-hidden className="text-zinc-300 sm:hidden">
            ·
          </span>
          <span className="font-medium text-zinc-800">{ticket.createdByStaffName ?? ticket.requesterName ?? "Sistema"}</span>
          <span aria-hidden className="text-zinc-300 max-sm:hidden">
            ·
          </span>
          <span className="font-heading text-[9.5px] font-bold uppercase tracking-[0.08em] text-zinc-400 max-sm:hidden">
            {ticket.channel}
          </span>
        </p>
      </div>
    </div>
  );
}
