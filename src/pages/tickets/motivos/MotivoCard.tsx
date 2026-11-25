import { FileText, Ticket } from "lucide-react";
import { PhoneCatalogCard } from "../../../components/phone-list/PhoneCatalogCard";
import { formatDateTime } from "../../../lib/format";
import type { TicketTopicResponse } from "../../../types/api";
import { MetaPill } from "../list/TicketCardCompact";
import { TILE_TONE } from "../list/ticketCardModel";
import { priorityBadgeClass } from "./motivoListModel";

interface MotivoCardProps {
  topic: TicketTopicResponse;
  isAdmin: boolean;
  /** El camino del departamento, no su nombre: dos departamentos pueden llamarse igual. */
  departmentPath: string | null;
  checked: boolean;
  busy: boolean;
  onToggleSelect: (id: number) => void;
  onEdit: (topic: TicketTopicResponse) => void;
  onToggleActive: (topic: TicketTopicResponse) => void;
  onDelete: (topic: TicketTopicResponse) => void;
}

/** Tarjeta de motivo para teléfono: nombre y estado, departamento, prioridad, formulario sugerido y tickets. */
export function MotivoCard({
  topic,
  isAdmin,
  departmentPath,
  checked,
  busy,
  onToggleSelect,
  onEdit,
  onToggleActive,
  onDelete,
}: MotivoCardProps) {
  return (
    <PhoneCatalogCard
      name={topic.name}
      active={topic.isActive}
      isAdmin={isAdmin}
      checked={checked}
      busy={busy}
      onToggleSelect={() => onToggleSelect(topic.id)}
      onEdit={() => onEdit(topic)}
      onToggleActive={() => onToggleActive(topic)}
      onDelete={() => onDelete(topic)}
      subtitle={departmentPath}
      pills={
        <>
          <span
            title="Prioridad predeterminada"
            className={`inline-flex h-7 items-center rounded-edge border px-2.5 text-[12px] font-medium ${priorityBadgeClass(
              topic.defaultPriority,
            )}`}
          >
            {topic.defaultPriority}
          </span>
          {topic.suggestedFormLabel && (
            // El nombre del formulario es largo: salta de línea en vez de cortarse.
            <span
              title="Formulario sugerido"
              className={`inline-flex min-h-7 min-w-0 max-w-full items-start gap-1.5 rounded-edge px-2.5 py-1.5 text-[12.5px] leading-snug ring-1 ring-inset ${TILE_TONE.none}`}
            >
              <FileText aria-hidden className="mt-0.5 size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
              <span className="min-w-0 break-words font-medium text-ink">{topic.suggestedFormLabel}</span>
            </span>
          )}
          <MetaPill tone="none" title="Tickets que usan este motivo">
            <Ticket aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
            <span className="truncate font-semibold tabular-nums text-ink">
              {topic.ticketCount} {topic.ticketCount === 1 ? "ticket" : "tickets"}
            </span>
          </MetaPill>
        </>
      }
      meta={<>Actualizado {formatDateTime(topic.updatedAt)}</>}
    />
  );
}
