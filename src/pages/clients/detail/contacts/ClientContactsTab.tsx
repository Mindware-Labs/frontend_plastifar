import { Plus, Users } from "lucide-react";
import { PhoneCardList } from "../../../../components/phone-list/PhoneCardList";
import { Button } from "../../../../components/ui/Button";
import { EmptyResult } from "../../../../components/ui/EmptyResult";
import { ClearFiltersButton } from "../../../../components/ui/FilterDropdown";
import { ListEmptyState } from "../../../../components/ui/ListEmptyState";
import { ListPanel } from "../../../../components/ui/ListPanel";
import { Pagination } from "../../../../components/ui/Pagination";
import { SearchInput } from "../../../../components/ui/SearchInput";
import { TableSkeleton } from "../../../../components/ui/Skeleton";
import { useIsMobile } from "../../../../hooks/useIsMobile";
import type { Contact } from "../../../../types/clients";
import { ClientCountChips, ClientCountChipsSkeleton } from "../ClientCountChips";
import { CONTACT_CHIPS } from "../clientDetailModel";
import { ClientPhoneListToolbar } from "../ClientPhoneListToolbar";
import { ListErrorRetry } from "../ListErrorRetry";
import type { ClientContactsList } from "../useClientContactsList";
import { ClientContactCard } from "./ClientContactCard";
import { ClientContactsTable } from "./ClientContactsTable";

const EMPTY_TITLE = "Todavía no tiene contactos registrados.";
const FILTERED_TITLE = "Ningún contacto coincide con este filtro o búsqueda.";

interface ClientContactsTabProps {
  contacts: ClientContactsList;
  canWrite: boolean;
  busyContactId: number | null;
  onAddContact: () => void;
  onEditContact: (contact: Contact) => void;
  onMakePrimary: (contact: Contact) => void;
  onToggleContact: (contact: Contact) => void;
}

/** Pestaña Contactos: búsqueda, filtro por estado, tabla paginada (tarjetas en teléfono) y estados vacíos. */
export function ClientContactsTab({
  contacts,
  canWrite,
  busyContactId,
  onAddContact,
  onEditContact,
  onMakePrimary,
  onToggleContact,
}: ClientContactsTabProps) {
  const { search, setSearch, chip, setChip, counts, page, loading, rows, error } = contacts;
  const phone = useIsMobile(639);

  const clearCriteria = () => {
    setSearch("");
    setChip("todos");
  };
  const addFirst = canWrite && (
    <Button size="sm" onClick={onAddContact}>
      <Plus className="h-[15px] w-[15px]" />
      Agregar el primero
    </Button>
  );
  const chips = (touch: boolean) =>
    counts === undefined ? (
      <ClientCountChipsSkeleton count={CONTACT_CHIPS.length} touch={touch} />
    ) : (
      <ClientCountChips
        ariaLabel="Vista de estado"
        items={CONTACT_CHIPS.map(({ key, label, countKey }) => ({ key, label, count: counts[countKey] }))}
        value={chip}
        onChange={setChip}
        touch={touch}
      />
    );

  if (phone) {
    return (
      <>
        {error !== null && <ListErrorRetry error={error} onRetry={contacts.refresh} />}

        <ClientPhoneListToolbar search={search} onSearch={setSearch} placeholder="Buscar contactos…" filters={chips(true)} />

        {/* The real empty state keeps its way out (add the first one); the shared card list has no slot for it. */}
        {!loading && rows.length === 0 && contacts.unfiltered ? (
          <section className="overflow-hidden rounded-card border border-line bg-white shadow-card">
            <ListEmptyState icon={Users} isFiltered={false} filteredTitle="" emptyTitle={EMPTY_TITLE} action={addFirst} />
          </section>
        ) : (
          <PhoneCardList
            rows={rows}
            data={page}
            loading={loading}
            hasError={error !== null}
            pageSize={contacts.pageSize}
            skeletonLabel="Cargando contactos"
            hasCriteria={!contacts.unfiltered}
            onClearCriteria={clearCriteria}
            empty={{ icon: Users, filteredTitle: FILTERED_TITLE, emptyTitle: EMPTY_TITLE, emptyDescription: "" }}
            noun="contactos"
            nounSingular="contacto"
            onPageChange={contacts.setPage}
            onPageSizeChange={contacts.setPageSize}
            renderCard={(contact) => (
              <ClientContactCard
                key={contact.id}
                contact={contact}
                canWrite={canWrite}
                busy={busyContactId === contact.id}
                onMakePrimary={onMakePrimary}
                onEdit={onEditContact}
                onToggle={onToggleContact}
              />
            )}
          />
        )}
      </>
    );
  }

  return (
    <>
      {error !== null && <ListErrorRetry error={error} onRetry={contacts.refresh} />}

      <ListPanel
        toolbar={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar por nombre, apellido o correo…"
                className="w-full sm:w-[240px]"
              />
              {search && <ClearFiltersButton onClick={() => setSearch("")} title="Limpiar búsqueda" />}
            </div>

            {chips(false)}
          </div>
        }
        footer={
          page !== null && (
            <Pagination
              loading={loading}
              page={page.page}
              pageSize={page.pageSize}
              total={page.total}
              totalPages={page.totalPages}
              onPageChange={contacts.setPage}
              onPageSizeChange={contacts.setPageSize}
              noun="contactos"
            />
          )
        }
      >
        {loading ? (
          error === null && <TableSkeleton rows={contacts.pageSize} columns={7} />
        ) : rows.length === 0 ? (
          contacts.unfiltered ? (
            <EmptyResult icon={Users} message={EMPTY_TITLE}>
              {addFirst}
            </EmptyResult>
          ) : (
            <EmptyResult message={FILTERED_TITLE} onClear={clearCriteria} />
          )
        ) : (
          <ClientContactsTable
            rows={rows}
            canWrite={canWrite}
            busyContactId={busyContactId}
            onMakePrimary={onMakePrimary}
            onEdit={onEditContact}
            onToggle={onToggleContact}
          />
        )}
      </ListPanel>
    </>
  );
}
