import { Banknote, CalendarDays, UserRound } from "lucide-react";
import { PhoneCaseCard } from "../../../components/phone-list/PhoneCaseCard";
import { formatDay } from "../../../lib/dates";
import { formatAmount } from "../../../lib/numbers";
import type { WithdrawalSummary } from "../../../types/withdrawals";
import { MetaPill, PlaceItem } from "../../tickets/list/TicketCardCompact";
import { WithdrawalStatusBadge } from "../WithdrawalStatusBadge";

interface WithdrawalCardProps {
  item: WithdrawalSummary;
  checked: boolean;
  onToggleSelect: (id: number) => void;
  onOpenSummary: (id: number) => void;
  onOpenDocument: (id: number) => void;
}

/** Tarjeta de solicitud de retiro para teléfono: número y estado, cliente, motivo, fecha, valor y quién la registró. */
export function WithdrawalCard({ item, checked, onToggleSelect, onOpenSummary, onOpenDocument }: WithdrawalCardProps) {
  const reason = item.errorOrigin ? `${item.reason} · Error de ${item.errorOrigin.toLowerCase()}` : item.reason;
  const author = `${item.requestedByName} · ${item.ticketNumber}`;

  return (
    <PhoneCaseCard
      code={item.number}
      checked={checked}
      onToggleSelect={() => onToggleSelect(item.id)}
      onOpen={() => onOpenSummary(item.id)}
      onOpenDocument={() => onOpenDocument(item.id)}
      openLabel={`Ver el resumen de la solicitud ${item.number}: ${item.clientName}`}
      documentLabel={`Documento oficial ${item.number}`}
      status={<WithdrawalStatusBadge status={item.status} />}
      title={item.clientName}
      subtitle={reason}
      pills={
        <>
          <MetaPill tone="none" title={`Fecha de la solicitud: ${formatDay(item.requestDate)}`}>
            <CalendarDays aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
            <span className="truncate font-medium tabular-nums text-ink">{formatDay(item.requestDate)}</span>
          </MetaPill>
          {item.currency && (
            <MetaPill tone="none" title="Valor total de la mercancía">
              <Banknote aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
              <span className="truncate font-semibold tabular-nums text-ink">{formatAmount(item.totalValue, item.currency)}</span>
            </MetaPill>
          )}
        </>
      }
      meta={<PlaceItem icon={UserRound} text={author} title={`Registrada por ${item.requestedByName} en el ticket ${item.ticketNumber}`} />}
    />
  );
}
