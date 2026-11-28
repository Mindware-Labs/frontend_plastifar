import { ArrowRight, Mail, Phone, Plus, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../../../../components/ui/Button";
import { CopyButton } from "../../../../components/ui/CopyButton";
import { formatPhoneNumber } from "../../../../lib/format";
import { CHANNEL_LINK_TOUCH, COPY_BUTTON_TOUCH } from "./clientDataParts";
import type { Contact } from "../../../../types/clients";

interface PrimaryContactCardProps {
  contact: Contact | null;
  /** Ruta base de la ficha (`/clientes/:id`). */
  basePath: string;
  totalContacts: number;
  canWrite: boolean;
  onAddContact: () => void;
}

/** Tarjeta destacada del contacto principal, o la invitación a agregar uno. */
export function PrimaryContactCard({ contact, basePath, totalContacts, canWrite, onAddContact }: PrimaryContactCardProps) {
  return (
    <div className="rounded-card border border-amber-200/80 bg-gradient-to-b from-amber-50/30 to-white shadow-card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-amber-100/80 bg-amber-50/60">
        <div className="flex items-center gap-2">
          <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
          <h3 className="font-heading text-[11.5px] font-bold uppercase tracking-wider text-amber-900">
            Contacto Principal
          </h3>
        </div>
        {contact && (
          <span className="text-[10px] font-semibold text-amber-700 bg-amber-100/80 px-1.5 py-0.5 rounded-edge">
            Designado
          </span>
        )}
      </div>

      <div className="p-4">
        {contact ? (
          <div className="space-y-3">
            <div>
              <div className="font-heading text-[14px] font-bold text-ink">
                {contact.firstName} {contact.lastName}
              </div>
              {contact.position && <div className="text-[12px] text-subtle mt-0.5">{contact.position}</div>}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-amber-100/60 text-[12px]">
              {contact.phone && (
                <div className="flex items-center justify-between">
                  <span className="text-subtle flex items-center gap-1.5">
                    <Phone className="h-3 w-3 text-faint" />
                    Teléfono
                  </span>
                  <div className="flex items-center gap-1 font-mono text-ink">
                    <a href={`tel:${contact.phone}`} className={`hover:text-brand-red ${CHANNEL_LINK_TOUCH}`}>
                      {formatPhoneNumber(contact.phone)}
                    </a>
                    <CopyButton text={contact.phone} label="Copiar teléfono" className={COPY_BUTTON_TOUCH} />
                  </div>
                </div>
              )}

              {contact.email && (
                <div className="flex items-start justify-between gap-3 max-sm:items-center">
                  <span className="flex shrink-0 items-center gap-1.5 text-subtle">
                    <Mail className="h-3 w-3 text-faint" />
                    Correo
                  </span>
                  <div className="flex min-w-0 items-start justify-end gap-1 text-right text-ink max-sm:items-center">
                    <a href={`mailto:${contact.email}`} className={`break-all hover:text-brand-red ${CHANNEL_LINK_TOUCH}`}>
                      {contact.email}
                    </a>
                    <CopyButton text={contact.email} label="Copiar correo" className={`shrink-0 ${COPY_BUTTON_TOUCH}`} />
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2">
              <Link
                to={`${basePath}/contactos`}
                className="flex items-center justify-center gap-1.5 w-full py-1.5 max-sm:min-h-11 text-[12px] font-semibold text-ink bg-white border border-line rounded-edge hover:bg-canvas transition-colors shadow-2xs"
              >
                Ver todos los contactos ({totalContacts})
                <ArrowRight className="h-3.5 w-3.5 text-faint" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="text-center py-2">
            <p className="text-[12px] text-subtle mb-3">Este cliente todavía no tiene un contacto principal designado.</p>
            {canWrite && (
              <Button size="sm" variant="secondary" className="w-full justify-center" onClick={onAddContact}>
                <Plus className="h-3.5 w-3.5" />
                Agregar contacto
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
