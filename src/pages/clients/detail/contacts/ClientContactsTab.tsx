import { Plus, Users } from "lucide-react";
import { Button } from "../../../../components/ui/Button";
import { EmptyResult } from "../../../../components/ui/EmptyResult";
import { ClearFiltersButton } from "../../../../components/ui/FilterDropdown";
import { ListPanel } from "../../../../components/ui/ListPanel";
import { Pagination } from "../../../../components/ui/Pagination";
import { SearchInput } from "../../../../components/ui/SearchInput";
import { TableSkeleton } from "../../../../components/ui/Skeleton";
import type { Contact } from "../../../../types/clients";
import { ClientCountChips, ClientCountChipsSkeleton } from "../ClientCountChips";
import { CONTACT_CHIPS } from "../clientDetailModel";
import { ListErrorRetry } from "../ListErrorRetry";
import type { ClientContactsList } from "../useClientContactsList";
import { ClientContactsTable } from "./ClientContactsTable";

interface ClientContactsTabProps {
  contacts: ClientContactsList;
  canWrite: boolean;
  busyContactId: number | null;
  onAddContact: () => void;
  onEditContact: (contact: Contact) => void;
  onMakePrimary: (contact: Contact) => void;
  onToggleContact: (contact: Contact) => void;
}

/** Pestaña Contactos: búsqueda, filtro por estado, tabla paginada y estados vacíos. */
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

            {counts === undefined ? (
              <ClientCountChipsSkeleton count={CONTACT_CHIPS.length} />
            ) : (
              <ClientCountChips
                ariaLabel="Vista de estado"
                items={CONTACT_CHIPS.map(({ key, label, countKey }) => ({ key, label, count: counts[countKey] }))}
                value={chip}
                onChange={setChip}
              />
            )}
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
            <EmptyResult icon={Users} message="Todavía no tiene contactos registrados.">
              {canWrite && (
                <Button size="sm" onClick={onAddContact}>
                  <Plus className="h-[15px] w-[15px]" />
                  Agregar el primero
                </Button>
              )}
            </EmptyResult>
          ) : (
            <EmptyResult
              message="Ningún contacto coincide con este filtro o búsqueda."
              onClear={() => {
                setSearch("");
                setChip("todos");
              }}
            />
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
