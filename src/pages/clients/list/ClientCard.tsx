import { Ban, CheckCircle2, Pencil, Ticket, Trash2, UserCheck, UserCog, Users, type LucideIcon } from "lucide-react";
import type { KeyboardEvent } from "react";
import { CardCheckbox } from "../../../components/phone-list/PhoneCatalogCard";
import { Badge } from "../../../components/ui/Badge";
import { StatusDot } from "../../../components/ui/StatusDot";
import type { Client } from "../../../types/clients";
import { MetaPill } from "../../tickets/list/TicketCardCompact";
import { contactsCellKind } from "./clientListModel";

interface ClientCardProps {
  client: Client;
  canWrite: boolean;
  checked: boolean;
  /** A row action is in flight: the card dims and ignores taps. */
  busy: boolean;
  salesRepName: string | null;
  onToggleSelect: (id: number) => void;
  onOpen: (id: number) => void;
  onReassign: (client: Client) => void;
  onEdit: (client: Client) => void;
  onToggleActive: (client: Client) => void;
  onDelete: (client: Client) => void;
}

/** 44 px card action: big enough for a thumb, never hover-only. */
export function ClientCardAction({
  label,
  icon: Icon,
  onClick,
  disabled,
  danger = false,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white shadow-2xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.97] active:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 ${
        danger ? "text-brand-red" : "text-zinc-600"
      }`}
    >
      <Icon className="size-[18px]" />
    </button>
  );
}

/** Phone client card: name and status, code and type, sales rep, tickets and contacts; the whole card opens the file. */
export function ClientCard({
  client,
  canWrite,
  checked,
  busy,
  salesRepName,
  onToggleSelect,
  onOpen,
  onReassign,
  onEdit,
  onToggleActive,
  onDelete,
}: ClientCardProps) {
  const contactsKind = contactsCellKind(client);
  const open = () => onOpen(client.id);

  return (
    <article
      tabIndex={0}
      role="button"
      aria-label={`Abrir la ficha de ${client.name} (${client.code})`}
      onClick={open}
      onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      }}
      data-checked={checked || undefined}
      aria-busy={busy || undefined}
      className={`relative flex min-w-0 cursor-pointer flex-col rounded-card border bg-white p-3.5 outline-none transition-[border-color,box-shadow,opacity] duration-200 active:bg-zinc-50/60 ${
        checked
          ? "border-brand-red/45 shadow-card ring-2 ring-brand-red/12"
          : "border-line shadow-card focus-visible:ring-2 focus-visible:ring-brand-red/25"
      } ${busy ? "pointer-events-none opacity-60" : ""}`}
    >
      <header className="flex items-start gap-3">
        {canWrite && (
          <CardCheckbox checked={checked} label={`Seleccionar ${client.name}`} onToggle={() => onToggleSelect(client.id)} />
        )}
        <div className="mt-[3px] min-w-0 flex-1">
          <h3
            title={client.name}
            className="break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink"
          >
            {client.name}
          </h3>
          <p className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-mono text-[12px] tabular-nums text-brand-gray">{client.code}</span>
            <Badge tone="neutral">{client.type}</Badge>
          </p>
        </div>
        <span className="mt-[3px] shrink-0">
          <StatusDot active={client.isActive} />
        </span>
      </header>

      <div className={`mt-2.5 flex flex-wrap gap-1.5 ${canWrite ? "pl-9" : ""}`}>
        <MetaPill tone={salesRepName ? "none" : "warn"} title={salesRepName ? `Vendedor: ${salesRepName}` : "Sin vendedor asignado"}>
          <UserCheck aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
          <span className={`truncate font-medium ${salesRepName ? "text-ink" : "text-warn"}`}>
            {salesRepName ?? "Sin vendedor"}
          </span>
        </MetaPill>
        <MetaPill tone="none" title="Tickets del cliente">
          <Ticket aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
          <span className="truncate font-semibold tabular-nums text-ink">
            {client.ticketCount} {client.ticketCount === 1 ? "ticket" : "tickets"}
          </span>
        </MetaPill>
        <MetaPill
          tone="none"
          title={contactsKind === "inFile" ? "Teléfono, correo o persona en la ficha del cliente" : "Contactos del cliente"}
        >
          <Users aria-hidden className="size-3.5 shrink-0 text-faint" strokeWidth={2.25} />
          <span className={`truncate ${contactsKind === "none" ? "text-faint" : "font-semibold tabular-nums text-ink"}`}>
            {contactsKind === "count"
              ? `${client.contactCount} ${client.contactCount === 1 ? "contacto" : "contactos"}`
              : contactsKind === "inFile"
                ? "Contacto en ficha"
                : "Sin contactos"}
          </span>
        </MetaPill>
      </div>

      {canWrite && (
        <footer className="mt-3 flex items-center justify-end gap-1.5 border-t border-line-soft pt-2.5">
          <ClientCardAction
            label={`Reasignar vendedor de ${client.name}`}
            icon={UserCog}
            onClick={() => onReassign(client)}
            disabled={busy}
          />
          <ClientCardAction label={`Editar ${client.name}`} icon={Pencil} onClick={() => onEdit(client)} disabled={busy} />
          <ClientCardAction
            label={client.isActive ? `Desactivar ${client.name}` : `Reactivar ${client.name}`}
            icon={client.isActive ? Ban : CheckCircle2}
            onClick={() => onToggleActive(client)}
            disabled={busy}
            danger={client.isActive}
          />
          <ClientCardAction
            label={`Eliminar ${client.name}`}
            icon={Trash2}
            onClick={() => onDelete(client)}
            disabled={busy}
            danger
          />
        </footer>
      )}
    </article>
  );
}
