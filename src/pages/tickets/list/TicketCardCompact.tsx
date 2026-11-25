import { MapPin, Network, Tag, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { TicketListItemResponse } from "../../../types/api";
import { CHIP, SLA_MARK, SLA_TEXT, TILE_TONE, slaLabel, type TicketCardView } from "./ticketCardModel";
import { PriorityMeter, SelectChip, StatusBeacon, TicketCardFooter } from "./ticketCardParts";
import { clientDotColor } from "./ticketListModel";

/** Dato corto con icono; la ruta, el motivo y la sede comparten una sola línea que se parte si hace falta. */
export function PlaceItem({ icon: Icon, text, title }: { icon: LucideIcon; text: string; title: string }) {
  return (
    <span title={title} className="flex min-w-0 max-w-full items-center gap-1">
      <Icon aria-hidden className="size-3 shrink-0 text-faint" strokeWidth={2.25} />
      <span className="truncate">{text}</span>
    </span>
  );
}

export function MetaPill({ tone, title, children }: { tone: keyof typeof TILE_TONE; title: string; children: ReactNode }) {
  return (
    <span
      title={title}
      className={`inline-flex h-7 min-w-0 items-center gap-1.5 rounded-edge px-2.5 text-[12.5px] leading-none ring-1 ring-inset ${TILE_TONE[tone]}`}
    >
      {children}
    </span>
  );
}

interface TicketCardCompactBodyProps {
  ticket: TicketListItemResponse;
  view: TicketCardView;
  checked: boolean;
  onToggleSelect: (id: number) => void;
}

/** Cuerpo de la tarjeta en teléfonos: código y estado, asunto a dos líneas, cliente, píldoras de prioridad y SLA, y pie. */
export function TicketCardCompactBody({ ticket: t, view, checked, onToggleSelect }: TicketCardCompactBodyProps) {
  const { sla, noSla, SlaIcon, activity, client, clientCode, topic, dept, priority, readOnly, priorityTone } = view;
  const slaTone = sla.tone === "overdue" ? "danger" : sla.tone === "warning" ? "warn" : "none";

  return (
    <>
      <header className="flex items-center justify-between gap-2">
        <SelectChip number={t.number} checked={checked} readOnly={readOnly} onToggle={() => onToggleSelect(t.id)} large />
        <StatusBeacon status={t.status} />
      </header>

      <h3
        title={t.subject}
        className="mt-2.5 line-clamp-2 break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink"
      >
        {t.subject}
      </h3>

      <div
        className="mt-2 flex min-w-0 items-center gap-2"
        title={client ? `Cliente: ${client}${clientCode ? ` (#${clientCode})` : ""}` : "Sin cliente asignado"}
      >
        <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${client ? clientDotColor(client) : "bg-zinc-300"}`} />
        <span className={`min-w-0 flex-1 truncate text-[12.5px] ${client ? "font-medium text-ink" : "text-faint"}`}>
          {client ?? "Sin cliente asignado"}
        </span>
        {clientCode && <span className={`${CHIP} border-line bg-white text-subtle`}>{clientCode}</span>}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <MetaPill tone={priorityTone} title={`Prioridad ${t.priority.toLowerCase()}`}>
          <PriorityMeter level={priority.level} bar={priority.bar} />
          <span className={priority.text}>{t.priority}</span>
        </MetaPill>

        <MetaPill tone={slaTone} title={`Compromiso SLA: ${slaLabel(sla.text)}`}>
          <SlaIcon className={`size-3.5 shrink-0 ${noSla ? "text-faint" : SLA_MARK[sla.tone].className}`} strokeWidth={2.25} />
          <span className={`truncate tabular-nums ${noSla ? "font-medium text-faint" : SLA_TEXT[sla.tone]}`}>
            {slaLabel(sla.text)}
          </span>
        </MetaPill>
      </div>

      {(dept || topic) && (
        <p className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11.5px] leading-4 text-subtle">
          {dept?.sede && <PlaceItem icon={MapPin} text={dept.sede} title={`Sede: ${dept.sede}`} />}
          {dept && (
            <PlaceItem
              icon={Network}
              text={dept.leaf}
              title={`Departamento: ${dept.parent ? `${dept.parent} / ` : ""}${dept.leaf}`}
            />
          )}
          {topic && <PlaceItem icon={Tag} text={topic} title={`Motivo: ${topic}`} />}
        </p>
      )}

      <TicketCardFooter ticket={t} activity={activity} className="mt-3 border-t border-line-soft pt-2.5" />
    </>
  );
}
