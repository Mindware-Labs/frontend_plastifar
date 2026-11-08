import type { Client, Contact } from "../../../../types/clients";
import { ClientActivityLinksCard } from "./ClientActivityLinksCard";
import { ClientChannelsCard } from "./ClientChannelsCard";
import { ClientIdentificationCard } from "./ClientIdentificationCard";
import { ClientNotesCard } from "./ClientNotesCard";
import { ClientQuickStats } from "./ClientQuickStats";
import { PrimaryContactCard } from "./PrimaryContactCard";

interface ClientDataTabProps {
  client: Client;
  salesRepName: string | null;
  primaryContact: Contact | null;
  basePath: string;
  totalContacts: number;
  totalTickets: number | null;
  canWrite: boolean;
  onAddContact: () => void;
}

/** Pestaña Datos: métricas arriba; identificación, canales y notas a la izquierda; contacto y actividad a la derecha. */
export function ClientDataTab({
  client,
  salesRepName,
  primaryContact,
  basePath,
  totalContacts,
  totalTickets,
  canWrite,
  onAddContact,
}: ClientDataTabProps) {
  return (
    <div className="space-y-3.5">
      <ClientQuickStats client={client} salesRepName={salesRepName} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <div className="lg:col-span-2 space-y-3.5">
          <ClientIdentificationCard client={client} salesRepName={salesRepName} />
          <ClientChannelsCard client={client} />
          <ClientNotesCard notes={client.notes} />
        </div>

        <div className="space-y-3.5">
          <PrimaryContactCard
            contact={primaryContact}
            basePath={basePath}
            totalContacts={totalContacts}
            canWrite={canWrite}
            onAddContact={onAddContact}
          />
          <ClientActivityLinksCard basePath={basePath} totalContacts={totalContacts} totalTickets={totalTickets} />
        </div>
      </div>
    </div>
  );
}
