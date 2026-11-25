import { CalendarDays, UserRound } from "lucide-react";
import { PhoneCaseCard } from "../../../components/phone-list/PhoneCaseCard";
import { formatDay } from "../../../lib/dates";
import { isHcaOverdue } from "../../../lib/quality";
import type { CorrectiveActionSheet } from "../../../types/quality";
import { MetaPill, PlaceItem } from "../../tickets/list/TicketCardCompact";
import { HcaStatusBadge } from "../StatusBadges";

interface HcaCardProps {
  item: CorrectiveActionSheet;
  checked: boolean;
  onToggleSelect: (id: number) => void;
  onOpenSummary: (id: number) => void;
  onOpenDocument: (id: number) => void;
}

/** Tarjeta de HCA para teléfono: código y estado, cliente, línea y planta, fecha de detección y responsable. */
export function HcaCard({ item, checked, onToggleSelect, onOpenSummary, onOpenDocument }: HcaCardProps) {
  const day = formatDay(item.detectedAt.slice(0, 10));

  return (
    <PhoneCaseCard
      code={item.number}
      checked={checked}
      onToggleSelect={() => onToggleSelect(item.id)}
      onOpen={() => onOpenSummary(item.id)}
      onOpenDocument={() => onOpenDocument(item.id)}
      openLabel={`Ver el resumen de la HCA ${item.number}: ${item.clientName}`}
      documentLabel={`Documento oficial ${item.number}`}
      status={<HcaStatusBadge status={item.status} overdue={isHcaOverdue(item)} />}
      title={item.clientName}
      subtitle={`${item.productLineName}${item.plantName ? ` · ${item.plantName}` : ""}`}
      pills={
        <MetaPill tone="none" title={`Fecha de detección: ${day}`}>
          <CalendarDays aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
          <span className="truncate font-medium tabular-nums text-ink">{day}</span>
        </MetaPill>
      }
      meta={<PlaceItem icon={UserRound} text={item.responsibleName} title={`Responsable: ${item.responsibleName}`} />}
    />
  );
}
