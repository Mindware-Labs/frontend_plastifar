import { Mail, MapPin, Phone } from "lucide-react";
import { CopyButton } from "../../../../components/ui/CopyButton";
import { DetailCard } from "../../../../components/ui/DetailCard";
import { formatPhoneNumber } from "../../../../lib/format";
import type { Client } from "../../../../types/clients";
import { ClientChannelRow, ClientInfoRow } from "./clientDataParts";

const EMPTY = <span className="text-faint">—</span>;

/** Persona de referencia, teléfono, correo y dirección física del cliente. */
export function ClientChannelsCard({ client }: { client: Client }) {
  return (
    <DetailCard icon={Phone} title="Canales de Contacto y Ubicación">
      <div className="px-4 py-1 divide-y divide-line-soft">
        <ClientInfoRow label="Persona de contacto">
          <span className="text-ink font-medium truncate max-w-[55%] text-right">
            {client.contactPersonName ?? <span className="text-faint font-normal">—</span>}
          </span>
        </ClientInfoRow>

        <ClientChannelRow icon={Phone} label="Teléfono principal">
          {client.phone ? (
            <>
              <a
                href={`tel:${client.phone}`}
                className="font-mono text-ink font-medium hover:text-brand-red transition-colors"
              >
                {formatPhoneNumber(client.phone)}
              </a>
              <CopyButton text={client.phone} label="Copiar teléfono" />
            </>
          ) : (
            EMPTY
          )}
        </ClientChannelRow>

        <ClientChannelRow icon={Mail} label="Correo electrónico">
          {client.email ? (
            <>
              <a
                href={`mailto:${client.email}`}
                className="text-ink font-medium hover:text-brand-red transition-colors truncate max-w-[260px]"
              >
                {client.email}
              </a>
              <CopyButton text={client.email} label="Copiar correo" />
            </>
          ) : (
            EMPTY
          )}
        </ClientChannelRow>

        <div className="flex items-start justify-between py-2.5 text-[12.5px]">
          <div className="flex items-center gap-2 text-subtle font-medium shrink-0">
            <MapPin className="h-3.5 w-3.5 text-faint" />
            <span>Dirección física</span>
          </div>
          <div className="text-right text-ink font-medium max-w-[340px] leading-relaxed">
            {client.address || <span className="text-faint font-normal">Sin dirección física registrada</span>}
          </div>
        </div>
      </div>
    </DetailCard>
  );
}
