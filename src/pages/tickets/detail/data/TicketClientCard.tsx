import { ArrowRight, Building2, Mail, Pencil, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { DetailCard } from "../../../../components/ui/DetailCard";
import { formatPhoneNumber } from "../../../../lib/format";
import type { TicketDetailResponse } from "../../../../types/api";
import { TicketCopyButton } from "./TicketCopyButton";

interface TicketClientCardProps {
  ticket: TicketDetailResponse;
  recipientEmail: string | null;
  /** Sin él (ticket cerrado o sin permiso de edición) la tarjeta es de solo lectura. */
  onEdit?: () => void;
}

export function TicketClientCard({ ticket, recipientEmail, onEdit }: TicketClientCardProps) {
  return (
    <DetailCard
      icon={Building2}
      title="Cliente y Contacto"
      aside={
        (ticket.clientCode || onEdit) && (
          <span className="flex items-center gap-1.5">
            {ticket.clientCode && (
              <span className="font-mono text-[11px] font-medium text-zinc-500 bg-white border border-zinc-200/80 px-2 py-0.5 rounded shadow-2xs tabular-nums">
                #{ticket.clientCode}
              </span>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                title={ticket.clientId ? "Cambiar cliente o contacto" : "Asignar cliente"}
                className="inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 text-[11px] font-medium text-zinc-600 shadow-2xs outline-none transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 active:scale-95 focus-visible:ring-2 focus-visible:ring-brand-red/25 motion-reduce:active:scale-100"
              >
                <Pencil className="size-3 text-zinc-400" />
                <span>{ticket.clientId ? "Cambiar" : "Asignar"}</span>
              </button>
            )}
          </span>
        )
      }
    >
      <div className="p-4 space-y-3">
        <ClientIdentity ticket={ticket} recipientEmail={recipientEmail} />

        <div className="pt-2 border-t border-zinc-100 divide-y divide-zinc-100 text-[12.5px]">
          <div className="flex items-center justify-between py-2">
            <span className="text-zinc-500 font-medium">Contacto</span>
            <span className="font-semibold text-zinc-800 text-right truncate max-w-[65%]" title={ticket.contactName ?? undefined}>
              {ticket.contactName ?? <span className="text-zinc-400 font-normal">Sin contacto</span>}
            </span>
          </div>

          {recipientEmail && (
            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-1.5 text-zinc-500 font-medium">
                <Mail className="size-3 text-zinc-400" />
                <span>Correo</span>
              </div>
              <div className="flex items-center gap-1.5 max-w-[65%]">
                <a
                  href={`mailto:${recipientEmail}`}
                  title={recipientEmail}
                  className="text-zinc-900 font-medium hover:text-brand-red truncate"
                >
                  {recipientEmail}
                </a>
                <TicketCopyButton text={recipientEmail} label="Copiar correo" />
              </div>
            </div>
          )}

          {ticket.contactPhone && (
            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-1.5 text-zinc-500 font-medium">
                <Phone className="size-3 text-zinc-400" />
                <span>Teléfono</span>
              </div>
              <div className="flex items-center gap-1.5">
                <a
                  href={`tel:${ticket.contactPhone}`}
                  className="font-mono text-zinc-900 font-medium hover:text-brand-red tabular-nums"
                >
                  {formatPhoneNumber(ticket.contactPhone)}
                </a>
                <TicketCopyButton text={ticket.contactPhone} label="Copiar teléfono" />
              </div>
            </div>
          )}
        </div>
      </div>
    </DetailCard>
  );
}

/** Cliente asociado; sin cliente, el correo destinatario; sin ninguno, un aviso. */
function ClientIdentity({ ticket, recipientEmail }: TicketClientCardProps) {
  if (ticket.clientName) {
    return (
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 font-heading text-[11px] font-bold tracking-[0.04em] text-zinc-700">
            {ticket.clientName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <span className="block truncate text-[13.5px] font-bold text-zinc-900 leading-tight" title={ticket.clientName}>
              {ticket.clientName}
            </span>
            {ticket.clientId && (
              <Link
                to={`/clientes/${ticket.clientId}`}
                className="inline-flex items-center gap-1 text-[11.5px] text-brand-red font-medium hover:underline mt-0.5"
              >
                <span>Ver ficha de cliente</span>
                <ArrowRight className="size-3" />
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (recipientEmail) {
    return (
      <div className="space-y-1 py-1">
        <p className="text-[11px] font-heading font-semibold uppercase tracking-wider text-zinc-400">
          Destinatario del correo
        </p>
        <div className="flex items-center gap-1.5 min-w-0">
          <a
            href={`mailto:${recipientEmail}`}
            title={recipientEmail}
            className="truncate text-[13px] font-semibold text-zinc-900 hover:text-brand-red"
          >
            {recipientEmail}
          </a>
          <TicketCopyButton text={recipientEmail} label="Copiar correo" />
        </div>
        {ticket.requesterName && <p className="text-[12px] text-zinc-600">{ticket.requesterName}</p>}
      </div>
    );
  }

  return <div className="py-2 text-[12.5px] text-zinc-400 italic">Sin cliente asociado</div>;
}
