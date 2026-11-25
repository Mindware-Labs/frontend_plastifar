import { Ticket } from "lucide-react";
import { PhoneCatalogCard } from "../../../components/phone-list/PhoneCatalogCard";
import { formatDateTime } from "../../../lib/format";
import type { TicketVerdictResponse } from "../../../types/api";
import { MetaPill } from "../list/TicketCardCompact";

interface VeredictoCardProps {
  verdict: TicketVerdictResponse;
  isAdmin: boolean;
  checked: boolean;
  busy: boolean;
  onToggleSelect: (id: number) => void;
  onEdit: (verdict: TicketVerdictResponse) => void;
  onToggleActive: (verdict: TicketVerdictResponse) => void;
  onDelete: (verdict: TicketVerdictResponse) => void;
}

/** Tarjeta de veredicto para teléfono: nombre y estado, tickets resueltos con él y acciones. */
export function VeredictoCard({
  verdict,
  isAdmin,
  checked,
  busy,
  onToggleSelect,
  onEdit,
  onToggleActive,
  onDelete,
}: VeredictoCardProps) {
  return (
    <PhoneCatalogCard
      name={verdict.name}
      active={verdict.isActive}
      isAdmin={isAdmin}
      checked={checked}
      busy={busy}
      onToggleSelect={() => onToggleSelect(verdict.id)}
      onEdit={() => onEdit(verdict)}
      onToggleActive={() => onToggleActive(verdict)}
      onDelete={() => onDelete(verdict)}
      pills={
        <MetaPill tone="none" title="Tickets solucionados con este veredicto">
          <Ticket aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
          <span className="truncate font-semibold tabular-nums text-ink">
            {verdict.ticketCount} {verdict.ticketCount === 1 ? "ticket" : "tickets"}
          </span>
        </MetaPill>
      }
      meta={<>Actualizado {formatDateTime(verdict.updatedAt)}</>}
    />
  );
}
