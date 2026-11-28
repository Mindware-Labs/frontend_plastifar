import { Ban, CheckCircle2, Mail, Pencil, Phone, Star } from "lucide-react";
import { PhoneCardAction } from "../../../../components/phone-list/PhoneCardAction";
import { StatusDot } from "../../../../components/ui/StatusDot";
import { formatPhoneNumber } from "../../../../lib/format";
import type { Contact } from "../../../../types/clients";
import { contactFullName, contactToggleLabel, isContactToggleLocked } from "../clientDetailModel";

interface ClientContactCardProps {
  contact: Contact;
  canWrite: boolean;
  busy: boolean;
  onMakePrimary: (contact: Contact) => void;
  onEdit: (contact: Contact) => void;
  onToggle: (contact: Contact) => void;
}

const CHANNEL_LINK =
  "flex min-h-10 min-w-0 items-center gap-2 rounded-lg px-1 -mx-1 text-[13px] text-ink outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-red/25 active:bg-zinc-50";

/** Phone contact card: name, position and status, primary mark, tap-to-call and tap-to-mail links, and 44 px actions. */
export function ClientContactCard({ contact, canWrite, busy, onMakePrimary, onEdit, onToggle }: ClientContactCardProps) {
  const name = contactFullName(contact);
  const canMakePrimary = canWrite && !contact.isPrimary && contact.isActive;

  return (
    <article
      aria-busy={busy || undefined}
      className={`flex min-w-0 flex-col rounded-card border border-line bg-white p-3.5 shadow-card transition-opacity duration-200 ${
        busy ? "pointer-events-none opacity-60" : ""
      }`}
    >
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-[14.5px] font-bold leading-[1.3] tracking-[-0.01em] text-ink">{name}</h3>
          <p className={`mt-0.5 break-words text-[12.5px] leading-snug ${contact.position ? "text-subtle" : "text-faint"}`}>
            {contact.position ?? "Sin cargo"}
          </p>
        </div>
        <span className="mt-[3px] flex shrink-0 flex-col items-end gap-1.5">
          <StatusDot active={contact.isActive} />
          {contact.isPrimary && (
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-[6px] border border-amber-200/80 bg-amber-50/70 px-1.5 py-0.5 text-[11.5px] font-semibold text-amber-800">
              <Star aria-hidden className="size-3 fill-amber-500 text-amber-500" />
              Principal
            </span>
          )}
        </span>
      </header>

      <div className="mt-2 flex min-w-0 flex-col">
        {contact.phone ? (
          <a href={`tel:${contact.phone}`} className={CHANNEL_LINK} aria-label={`Llamar a ${name}`}>
            <Phone aria-hidden className="size-4 shrink-0 text-faint" />
            <span className="truncate tabular-nums">{formatPhoneNumber(contact.phone)}</span>
          </a>
        ) : (
          <p className="flex min-h-10 items-center gap-2 text-[13px] text-faint">
            <Phone aria-hidden className="size-4 shrink-0" />
            Sin teléfono
          </p>
        )}
        {contact.email ? (
          <a href={`mailto:${contact.email}`} className={CHANNEL_LINK} aria-label={`Escribir a ${name}`}>
            <Mail aria-hidden className="size-4 shrink-0 text-faint" />
            <span className="min-w-0 break-all">{contact.email}</span>
          </a>
        ) : (
          <p className="flex min-h-10 items-center gap-2 text-[13px] text-faint">
            <Mail aria-hidden className="size-4 shrink-0" />
            Sin correo
          </p>
        )}
      </div>

      {canWrite && (
        <footer className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-line-soft pt-2.5">
          {canMakePrimary ? (
            <button
              type="button"
              onClick={() => onMakePrimary(contact)}
              disabled={busy}
              className="inline-flex h-11 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-[13px] font-medium text-zinc-700 shadow-2xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand-red/25 active:scale-[0.97] active:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Star aria-hidden className="size-4 shrink-0 text-amber-500" />
              <span className="truncate">Hacer principal</span>
            </button>
          ) : (
            <span aria-hidden />
          )}
          <div className="flex shrink-0 items-center gap-1.5">
            <PhoneCardAction label={`Editar a ${name}`} icon={Pencil} onClick={() => onEdit(contact)} disabled={busy} />
            <PhoneCardAction
              label={contactToggleLabel(contact)}
              icon={contact.isActive ? Ban : CheckCircle2}
              onClick={() => onToggle(contact)}
              disabled={isContactToggleLocked(contact) || busy}
              danger={contact.isActive && !contact.isPrimary}
            />
          </div>
        </footer>
      )}
    </article>
  );
}
