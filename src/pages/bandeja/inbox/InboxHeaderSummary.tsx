import { HeaderTag } from "../../../components/ui/HeaderTag";
import type { EmailListResponse } from "../../../types/api";
import type { FolderKey, TicketFilter } from "./inboxModel";

interface InboxHeaderSummaryProps {
  folder: FolderKey;
  folderTitle: string;
  data: EmailListResponse | null;
  folderTotal: number;
  folderUnread: number;
  assignedUnseen: number | undefined;
  ticketFilter: TicketFilter;
  onSelectFilter: (filter: TicketFilter) => void;
}

const SEPARATOR = (
  <span aria-hidden className="text-zinc-300">
    ·
  </span>
);

/** Etiquetas de la cabecera: total, sin leer y, en la bandeja, sin responder y míos; cada una filtra. */
export function InboxHeaderSummary({
  folder,
  folderTitle,
  data,
  folderTotal,
  folderUnread,
  assignedUnseen,
  ticketFilter,
  onSelectFilter,
}: InboxHeaderSummaryProps) {
  if (!data) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-zinc-400">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-300" />
        Cargando correos…
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 tabular-nums">
      <HeaderTag
        label={folderTotal === 1 ? "conversación" : "conversaciones"}
        count={folderTotal}
        active={ticketFilter === "todos"}
        onClick={() => onSelectFilter("todos")}
        tone="neutral"
        title={`Mostrar todos los correos de ${folderTitle}`}
      />

      {folderUnread > 0 && (
        <>
          {SEPARATOR}
          <HeaderTag
            label="sin leer"
            count={folderUnread}
            active={false}
            onClick={() => onSelectFilter("todos")}
            tone="emerald"
            dot
            dotPulse
            title={`${folderUnread} correos sin leer`}
          />
        </>
      )}

      {folder === "inbox" && (data.counts.unanswered > 0 || ticketFilter === "sin-responder") && (
        <>
          {SEPARATOR}
          <HeaderTag
            label="sin responder"
            count={data.counts.unanswered}
            active={ticketFilter === "sin-responder"}
            onClick={() => onSelectFilter("sin-responder")}
            tone="red"
            dot
            title="Filtrar por correos sin responder"
          />
        </>
      )}

      {folder === "inbox" && (Boolean(assignedUnseen) || ticketFilter === "mios") && (
        <>
          {SEPARATOR}
          <HeaderTag
            label="míos"
            count={data.counts.mine}
            active={ticketFilter === "mios"}
            onClick={() => onSelectFilter("mios")}
            tone="blue"
            dot
            dotPulse={Boolean(assignedUnseen)}
            title="Filtrar por mis conversaciones asignadas"
          />
        </>
      )}
    </div>
  );
}
