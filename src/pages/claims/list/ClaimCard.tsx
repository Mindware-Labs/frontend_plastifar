import { Banknote, CalendarDays, ClipboardList, Factory } from "lucide-react";
import { PhoneCaseCard } from "../../../components/phone-list/PhoneCaseCard";
import { formatDay } from "../../../lib/dates";
import { formatAmount } from "../../../lib/numbers";
import { topicRequiresOther, type ClaimSummary } from "../../../types/claims";
import { MetaPill, PlaceItem } from "../../tickets/list/TicketCardCompact";
import { ClaimStatusBadge } from "../ClaimStatusBadge";

interface ClaimCardProps {
  claim: ClaimSummary;
  checked: boolean;
  onToggleSelect: (id: number) => void;
  onOpenSummary: (id: number) => void;
  onOpenDocument: (id: number) => void;
}

/** Tarjeta de reclamación para teléfono: ticket y estado, cliente, motivo, fecha, monto y plantas. */
export function ClaimCard({ claim, checked, onToggleSelect, onOpenSummary, onOpenDocument }: ClaimCardProps) {
  const reason = topicRequiresOther(claim.reason) && claim.reasonOther ? `Otros · ${claim.reasonOther}` : claim.reason;
  const plants = claim.plants.join(", ");

  return (
    <PhoneCaseCard
      code={claim.ticketNumber}
      checked={checked}
      onToggleSelect={() => onToggleSelect(claim.id)}
      onOpen={() => onOpenSummary(claim.id)}
      onOpenDocument={() => onOpenDocument(claim.id)}
      openLabel={`Ver el resumen de la reclamación ${claim.ticketNumber}: ${claim.clientName}`}
      documentLabel={`Documento oficial de ${claim.ticketNumber}`}
      status={
        <span className="flex items-center gap-1.5">
          <ClaimStatusBadge status={claim.status} />
          {claim.hasHca && <ClipboardList aria-label="Tiene una HCA ligada al ticket" className="size-3.5 text-faint" />}
        </span>
      }
      title={claim.clientName}
      subtitle={reason}
      pills={
        <>
          <MetaPill tone="none" title={`Fecha de la reclamación: ${formatDay(claim.claimDate)}`}>
            <CalendarDays aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
            <span className="truncate font-medium tabular-nums text-ink">{formatDay(claim.claimDate)}</span>
          </MetaPill>
          {claim.currency && (
            <MetaPill tone="none" title="Monto total reclamado">
              <Banknote aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
              <span className="truncate font-semibold tabular-nums text-ink">{formatAmount(claim.totalAmount, claim.currency)}</span>
            </MetaPill>
          )}
        </>
      }
      meta={plants ? <PlaceItem icon={Factory} text={plants} title={`Plantas: ${plants}`} /> : undefined}
    />
  );
}
