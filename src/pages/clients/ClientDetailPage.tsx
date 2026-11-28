import { useState } from "react";
import { useParams } from "react-router-dom";
import { NavToggleClaim } from "../../components/app/HeaderNavToggle";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { ClientDetailSkeleton } from "../../components/ui/Skeleton";
import { useDynamicBreadcrumb } from "../../context/useBreadcrumb";
import { usePermissions } from "../../hooks/usePermissions";
import { TicketSummaryDrawer } from "../tickets/TicketSummaryDrawer";
import { ClientActivityPanel } from "./ClientActivityPanel";
import { ClientDetailHeader, ClientLoadError, ClientPhoneIdentity } from "./detail/ClientDetailHeader";
import { clientDetailSections, findPrimaryContact, type ClientDetailSection } from "./detail/clientDetailModel";
import { ClientEditDialogs, type ContactDialog } from "./detail/ClientEditDialogs";
import { ClientContactsTab } from "./detail/contacts/ClientContactsTab";
import { useContactActions } from "./detail/contacts/useContactActions";
import { ClientDataTab } from "./detail/data/ClientDataTab";
import { ClientTicketHistoryTab } from "./detail/history/ClientTicketHistoryTab";
import { useClientContactsList } from "./detail/useClientContactsList";
import { useClientRecord } from "./detail/useClientRecord";
import { useClientTicketHistory } from "./detail/useClientTicketHistory";
import { useSalesRepName } from "./detail/useSalesRepName";

interface ClientDetailPageProps {
  section: ClientDetailSection;
}

/** Ficha del cliente: datos, actividad, contactos e historial de tickets, con la edición de ficha y contactos. */
export function ClientDetailPage({ section }: ClientDetailPageProps) {
  const { id } = useParams();
  const { can } = usePermissions();
  const canWrite = can("clients.write");

  const { clientId, client, setClient, previewContacts, error, setError, loadRecord, reloadAfterChange } =
    useClientRecord(id);
  const [editingClient, setEditingClient] = useState(false);
  const [contactDialog, setContactDialog] = useState<ContactDialog>(null);
  useDynamicBreadcrumb(client?.name ?? null);

  const contacts = useClientContactsList(clientId);
  const history = useClientTicketHistory(clientId, client?.name);
  const salesRepName = useSalesRepName(client?.salesRepStaffId ?? null);

  const refreshAfterContactChange = () => {
    contacts.refresh();
    return reloadAfterChange();
  };
  const contactActions = useContactActions({ refreshAfterChange: refreshAfterContactChange, setError });

  const totalContacts = contacts.counts?.all ?? client?.contactCount ?? 0;
  const sections = clientDetailSections(id, totalContacts, history.total);
  const retryLoad = () => void loadRecord();

  if (error !== null && client === null) return <ClientLoadError sections={sections} error={error} onRetry={retryLoad} />;
  if (client === null) {
    return (
      <>
        <NavToggleClaim />
        <ClientDetailSkeleton section={section} />
      </>
    );
  }

  const openNewContact = () => setContactDialog("nuevo");

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <ClientDetailHeader
        client={client}
        sections={sections}
        counts={{ contacts: totalContacts, tickets: history.total }}
        canWrite={canWrite}
        onEditClient={() => setEditingClient(true)}
        onNewContact={openNewContact}
      />

      <div className="flex-1 min-h-0 overflow-y-auto pb-8">
        {/* Same band as MODULE_HEADER_SYMMETRIC_BAND_CLASS from sm up; on phones the 88 px of side band go to the content. */}
        <div className="w-full min-w-0 sm:pl-11 sm:pr-11">
          <ClientPhoneIdentity client={client} className="mb-3 sm:hidden" />
          {error !== null && (
            <ErrorRetry className="mb-3" onRetry={retryLoad}>
              {error}
            </ErrorRetry>
          )}

          <div key={section} className="animate-plf-apple-tab">
            {section === "datos" && (
              <ClientDataTab
                client={client}
                salesRepName={salesRepName}
                primaryContact={findPrimaryContact(contacts.rows, previewContacts)}
                basePath={`/clientes/${id}`}
                totalContacts={totalContacts}
                totalTickets={history.total}
                canWrite={canWrite}
                onAddContact={openNewContact}
              />
            )}

            {section === "contactos" && (
              <ClientContactsTab
                contacts={contacts}
                canWrite={canWrite}
                busyContactId={contactActions.busyContactId}
                onAddContact={openNewContact}
                onEditContact={setContactDialog}
                onMakePrimary={contactActions.makePrimary}
                onToggleContact={contactActions.askToggleContact}
              />
            )}

            {section === "actividad" && (
              <ClientActivityPanel
                key={client.id}
                clientId={client.id}
                ticketsOpen={history.counts?.open ?? null}
                ticketsTotal={history.total}
              />
            )}

            {section === "historial" && <ClientTicketHistoryTab history={history} />}
          </div>
        </div>
      </div>

      <ClientEditDialogs
        client={client}
        editingClient={editingClient}
        onCloseClient={() => setEditingClient(false)}
        onClientSaved={setClient}
        contactDialog={contactDialog}
        isFirstContact={totalContacts === 0}
        onCloseContact={() => setContactDialog(null)}
        onContactSaved={() => void refreshAfterContactChange()}
      />

      {history.summaryTicketId !== null && (
        <TicketSummaryDrawer
          ticketId={history.summaryTicketId}
          getReturnSnapshot={history.getReturnSnapshot}
          onClose={() => history.setSummaryTicketId(null)}
        />
      )}

      {contactActions.confirmation && (
        <ConfirmDialog {...contactActions.confirmation} onClose={contactActions.closeConfirmation} />
      )}
    </div>
  );
}
