import { Ticket } from "lucide-react";
import { EmptyResult } from "../../../../components/ui/EmptyResult";
import { ClearFiltersButton } from "../../../../components/ui/FilterDropdown";
import { ListEmptyState } from "../../../../components/ui/ListEmptyState";
import { ListPanel } from "../../../../components/ui/ListPanel";
import { Pagination } from "../../../../components/ui/Pagination";
import { SearchInput } from "../../../../components/ui/SearchInput";
import { TableSkeleton } from "../../../../components/ui/Skeleton";
import { ClientCountChips } from "../ClientCountChips";
import { ticketChipItems } from "../clientDetailModel";
import { ListErrorRetry } from "../ListErrorRetry";
import type { ClientTicketHistory } from "../useClientTicketHistory";
import { ClientTicketsTable } from "./ClientTicketsTable";

/** Pestaña Historial de tickets: búsqueda, filtro abiertos/cerrados y tabla paginada. */
export function ClientTicketHistoryTab({ history }: { history: ClientTicketHistory }) {
  const { search, setSearch, chip, page, loading, rows, error } = history;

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
          search || chip !== "todos" ? (
            <EmptyResult message="Ningún ticket coincide con este filtro o búsqueda." onClear={history.clearFilters} />
          ) : (
            <ListEmptyState
              icon={Ticket}
              isFiltered={false}
              filteredTitle=""
              emptyTitle="Este cliente todavía no tiene tickets registrados."
              emptyDescription="Los tickets registrados para este cliente aparecerán automáticamente aquí."
            />
          )
        ) : (
          <ClientTicketsTable rows={rows} onOpenSummary={history.setSummaryTicketId} onOpenFullView={history.openFullView} />
        )}
      </ListPanel>
    </>
  );
}
