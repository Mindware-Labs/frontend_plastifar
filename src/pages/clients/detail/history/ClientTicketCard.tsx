import { CalendarPlus, MapPin, Network, Tag } from "lucide-react";
import type { KeyboardEvent, SyntheticEvent } from "react";
import { formatDateTime } from "../../../../lib/format";
import type { TicketListItemResponse } from "../../../../types/api";
import { deriveTicketCard } from "../../../tickets/list/ticketCardModel";
import { MetaPill, PlaceItem } from "../../../tickets/list/TicketCardCompact";
import { PriorityMeter, StatusBeacon, TicketCardFooter } from "../../../tickets/list/ticketCardParts";
import { ticketDisplayCode } from "../clientDetailModel";

/** Same geometry as the large `SelectChip` of the phone ticket card, without selection: there is no bulk action here. */
const CODE_CHIP =
  "inline-flex h-7 min-w-0 shrink-0 items-center whitespace-nowrap rounded-[6px] border border-line bg-canvas px-2 font-heading text-[12px] font-semibold leading-none tabular-nums text-subtle";

interface ClientTicketCardProps {
  ticket: TicketListItemResponse;
  /** Opens the full ticket view, keeping the way back to this history. */
  onOpen: (event: Pick<SyntheticEvent, "stopPropagation" | "preventDefault">, ticket: TicketListItemResponse) => void;
}

/**
 * Phone card of a client's ticket, with the look of the compact ticket card: code and status, subject,
 * priority, department and creation date, and assignee with last activity. The client line is left out:
 * every ticket here is this client's. The whole card opens the ticket.
 */
export function ClientTicketCard({ ticket: t, onOpen }: ClientTicketCardProps) {
  const { activity, topic, dept, priority, priorityTone } = deriveTicketCard(t, t.departmentName);
  const code = ticketDisplayCode(t);

  return (
    <article
      tabIndex={0}
      role="link"
      aria-label={`Abrir ticket ${code}: ${t.subject}`}
      onClick={(event) => onOpen(event, t)}
      onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") onOpen(event, t);
      }}
      className="group relative flex min-w-0 cursor-pointer flex-col rounded-card border border-line bg-white p-3.5 shadow-card outline-none transition-[border-color,box-shadow] duration-200 focus-visible:ring-2 focus-visible:ring-brand-red/25 active:bg-zinc-50/60"
    >
      <header className="flex items-center justify-between gap-2">
        <span className={CODE_CHIP}>{code}</span>
        <StatusBeacon status={t.status} />
      </header>

      <h3
        title={t.subject}
        className="mt-2.5 line-clamp-2 break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink"
      >
        {t.subject}
      </h3>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <MetaPill tone={priorityTone} title={`Prioridad ${t.priority.toLowerCase()}`}>
          <PriorityMeter level={priority.level} bar={priority.bar} />
          <span className={priority.text}>{t.priority}</span>
        </MetaPill>
      </div>

      <p className="mt-2.5 flex min-w-0 flex-wrap gap-x-3 gap-y-1 text-[11.5px] leading-4 text-subtle">
        {dept?.sede && <PlaceItem icon={MapPin} text={dept.sede} title={`Sede: ${dept.sede}`} />}
        <PlaceItem
          icon={Network}
          text={dept?.leaf ?? "Sin departamento"}
          title={dept ? `Departamento: ${dept.parent ? `${dept.parent} / ` : ""}${dept.leaf}` : "Sin departamento"}
        />
        {topic && <PlaceItem icon={Tag} text={topic} title={`Motivo: ${topic}`} />}
        <PlaceItem icon={CalendarPlus} text={`Creado ${formatDateTime(t.createdAt)}`} title="Fecha de creación" />
      </p>

      <TicketCardFooter ticket={t} activity={activity} className="mt-3 border-t border-line-soft pt-2.5" />
    </article>
  );
}
