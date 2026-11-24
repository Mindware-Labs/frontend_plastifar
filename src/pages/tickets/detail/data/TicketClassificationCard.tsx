import { Pencil, Tag } from "lucide-react";
import type { ReactNode } from "react";
import { DetailCard } from "../../../../components/ui/DetailCard";
import { formatDateTime } from "../../../../lib/format";
import { formatTicketProductsSummary } from "../../../../lib/ticketProducts";
import type { TicketDetailResponse } from "../../../../types/api";
import { TicketCopyButton } from "./TicketCopyButton";

interface TicketClassificationCardProps {
  ticket: TicketDetailResponse;
  departmentLabel: string | null | undefined;
  /** Sin valor no se ofrece editar la clasificación. */
  onEdit?: () => void;
}

export function TicketClassificationCard({ ticket, departmentLabel, onEdit }: TicketClassificationCardProps) {
  const productsSummary = formatTicketProductsSummary(ticket.products);

  return (
    <DetailCard
      icon={Tag}
      title="Clasificación y Enrutamiento"
      aside={
        onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 text-[11px] font-medium text-zinc-600 shadow-2xs outline-none transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 active:scale-95 focus-visible:ring-2 focus-visible:ring-brand-red/25 motion-reduce:active:scale-100"
          >
            <Pencil className="size-3 text-zinc-400" />
            <span className="max-sm:hidden">Editar clasificación</span>
            <span className="sm:hidden">Editar</span>
          </button>
        )
      }
    >
      <div className="px-4 py-1 divide-y divide-zinc-100">
        <Row label="Asunto">
          <div className="flex items-center gap-1.5 max-w-[70%]">
            <span className="font-semibold text-zinc-900 text-right truncate" title={ticket.subject}>
              {ticket.subject}
            </span>
            <TicketCopyButton text={ticket.subject} label="Copiar asunto" />
          </div>
        </Row>

        <Row label="Código / Número">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-zinc-800 tabular-nums font-semibold">{ticket.number}</span>
            <TicketCopyButton text={ticket.number} label="Copiar código" />
          </div>
        </Row>

        <Row label="Departamento">
          <span className="text-zinc-800 font-medium text-right truncate max-w-[65%]" title={departmentLabel ?? undefined}>
            {departmentLabel ?? "—"}
          </span>
        </Row>

        <Row label="Motivo">
          <span className="text-zinc-800 font-medium text-right truncate max-w-[65%]" title={ticket.topicName ?? undefined}>
            {ticket.topicName ?? "—"}
          </span>
        </Row>

        <div className="flex items-start justify-between gap-3 py-2 text-[12.5px]">
          <span className="text-zinc-500 font-medium shrink-0">Productos</span>
          <span className="text-zinc-800 font-medium text-right max-w-[65%]" title={productsSummary ?? undefined}>
            {productsSummary ?? <span className="text-zinc-400 font-normal">Sin especificar</span>}
          </span>
        </div>

        <Row label="Canal de origen">
          <span className="capitalize text-zinc-800 font-medium bg-zinc-100 border border-zinc-200/80 px-2 py-0.5 rounded text-[11.5px]">
            {ticket.channel}
          </span>
        </Row>

        <Row label="Creado por">
          <span className="text-zinc-800 font-medium">
            {ticket.createdByStaffName ?? ticket.requesterName ?? "Sistema"}
            <span className="text-zinc-400 font-normal ml-1.5">({formatDateTime(ticket.createdAt)})</span>
          </span>
        </Row>
      </div>
    </DetailCard>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 text-[12.5px]">
      <span className="text-zinc-500 font-medium">{label}</span>
      {children}
    </div>
  );
}
