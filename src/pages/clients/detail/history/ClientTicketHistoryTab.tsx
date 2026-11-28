import { Ticket } from "lucide-react";
import { PhoneCardList } from "../../../../components/phone-list/PhoneCardList";
import { EmptyResult } from "../../../../components/ui/EmptyResult";
import { ClearFiltersButton } from "../../../../components/ui/FilterDropdown";
import { ListEmptyState } from "../../../../components/ui/ListEmptyState";
import { ListPanel } from "../../../../components/ui/ListPanel";
import { Pagination } from "../../../../components/ui/Pagination";
import { SearchInput } from "../../../../components/ui/SearchInput";
import { TableSkeleton } from "../../../../components/ui/Skeleton";
import { useIsMobile } from "../../../../hooks/useIsMobile";
import { ClientCountChips } from "../ClientCountChips";
import { ticketChipItems } from "../clientDetailModel";
import { ClientPhoneListToolbar } from "../ClientPhoneListToolbar";
import { ListErrorRetry } from "../ListErrorRetry";
import type { ClientTicketHistory } from "../useClientTicketHistory";
import { ClientTicketCard } from "./ClientTicketCard";
import { ClientTicketsTable } from "./ClientTicketsTable";

const EMPTY_TITLE = "Este cliente todavía no tiene tickets registrados.";
const EMPTY_DESCRIPTION = "Los tickets registrados para este cliente aparecerán automáticamente aquí.";
const FILTERED_TITLE = "Ningún ticket coincide con este filtro o búsqueda.";

/** Pestaña Historial de tickets: búsqueda, filtro abiertos/cerrados y tabla paginada (tarjetas en teléfono). */
export function ClientTicketHistoryTab({ history }: { history: ClientTicketHistory }) {
  const { search, setSearch, chip, page, loading, rows, error } = history;
  const phone = useIsMobile(639);
  const filtered = Boolean(search) || chip !== "todos";

  if (phone) {
    return (
      <>
        {error !== null && <ListErrorRetry error={error} onRetry={history.refresh} />}

        <ClientPhoneListToolbar
          search={search}
          onSearch={setSearch}
          placeholder="Buscar por número o asunto…"
          filters={
            <ClientCountChips
              ariaLabel="Filtro de tickets"
              items={ticketChipItems(history.total, history.counts?.open)}
              value={chip}
              onChange={history.setChip}
              touch
            />
          }
        />

        <PhoneCardList
          rows={rows}
          data={page}
          loading={loading}
          hasError={error !== null}
          pageSize={history.pageSize}
          skeletonLabel="Cargando tickets"
          hasCriteria={filtered}
          onClearCriteria={history.clearFilters}
          empty={{ icon: Ticket, filteredTitle: FILTERED_TITLE, emptyTitle: EMPTY_TITLE, emptyDescription: EMPTY_DESCRIPTION }}
          noun="tickets"
          nounSingular="ticket"
          onPageChange={history.setPage}
          onPageSizeChange={history.setPageSize}
          renderCard={(ticket) => <ClientTicketCard key={ticket.id} ticket={ticket} onOpen={history.openFullView} />}
        />
      </>
    );
  }

  return (
    <>
      {error !== null && <ListErrorRetry error={error} onRetry={history.refresh} />}

      <ListPanel
        toolbar={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar por número o asunto…"
                className="w-full sm:w-[240px]"
              />
              {search && <ClearFiltersButton onClick={() => setSearch("")} title="Limpiar búsqueda" />}
            </div>

            <ClientCountChips
              ariaLabel="Filtro de tickets"
              items={ticketChipItems(history.total, history.counts?.open)}
              value={chip}
              onChange={history.setChip}
            />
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
              onPageChange={history.setPage}
              onPageSizeChange={history.setPageSize}
              noun="tickets"
            />
          )
        }
      >
        {loading ? (
          error === null && <TableSkeleton rows={history.pageSize} columns={7} />
        ) : rows.length === 0 ? (
          filtered ? (
            <EmptyResult message={FILTERED_TITLE} onClear={history.clearFilters} />
          ) : (
            <ListEmptyState
              icon={Ticket}
              isFiltered={false}
              filteredTitle=""
              emptyTitle={EMPTY_TITLE}
              emptyDescription={EMPTY_DESCRIPTION}
            />
          )
        ) : (
          <ClientTicketsTable rows={rows} onOpenSummary={history.setSummaryTicketId} onOpenFullView={history.openFullView} />
        )}
      </ListPanel>
    </>
  );
}
