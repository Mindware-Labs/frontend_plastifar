import { CalendarDays, ShieldAlert, Truck } from "lucide-react";
import { PhoneCaseCard } from "../../../components/phone-list/PhoneCaseCard";
import { formatDay } from "../../../lib/dates";
import type { DiscrepancySummary } from "../../../types/discrepancies";
import { MetaPill, PlaceItem } from "../../tickets/list/TicketCardCompact";
import { DiscrepancyStatusBadge } from "../DiscrepancyStatusBadge";

interface DiscrepancyCardProps {
  item: DiscrepancySummary;
  checked: boolean;
  onToggleSelect: (id: number) => void;
  onOpenSummary: (id: number) => void;
  onOpenDocument: (id: number) => void;
}

/** Tarjeta de investigación de discrepancia para teléfono: número y estado, cliente, ticket, fecha, hallazgo y despachadores. */
export function DiscrepancyCard({ item, checked, onToggleSelect, onOpenSummary, onOpenDocument }: DiscrepancyCardProps) {
  const dispatchers = item.dispatchers.join(", ");
  const day = formatDay(item.createdAt.slice(0, 10));

  return (
    <PhoneCaseCard
      code={item.number}
      checked={checked}
      onToggleSelect={() => onToggleSelect(item.id)}
      onOpen={() => onOpenSummary(item.id)}
      onOpenDocument={() => onOpenDocument(item.id)}
      openLabel={`Ver el resumen de la investigación ${item.number}`}
      documentLabel={`Documento oficial ${item.number}`}
      status={<DiscrepancyStatusBadge status={item.status} />}
      title={item.clientName ?? "Sin cliente"}
      subtitle={
        <>
          Ticket <span className="font-mono">{item.ticketNumber}</span>
        </>
      }
      pills={
        <>
          <MetaPill tone="none" title={`Fecha de registro: ${day}`}>
            <CalendarDays aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
            <span className="truncate font-medium tabular-nums text-ink">{day}</span>
          </MetaPill>
          {item.hasSecurityFinding && (
            <MetaPill tone="danger" title="Algún punto de seguridad del 1 al 8 es positivo">
              <ShieldAlert aria-hidden className="size-3.5 shrink-0 text-red-600" strokeWidth={2.25} />
              <span className="font-semibold text-red-700">Hallazgo</span>
            </MetaPill>
          )}
        </>
      }
      meta={dispatchers ? <PlaceItem icon={Truck} text={dispatchers} title={`Despachadores: ${dispatchers}`} /> : undefined}
    />
  );
}
