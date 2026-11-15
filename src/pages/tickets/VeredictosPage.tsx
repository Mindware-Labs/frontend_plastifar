import { Gavel, Plus } from "lucide-react";
import { ticketVerdictsApi } from "../../api/ticketVerdicts";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { StatusTagSummary } from "../../components/app/StatusTagSummary";
import { Button } from "../../components/ui/Button";
import { ClearFiltersButton } from "../../components/ui/FilterDropdown";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { usePermissions } from "../../hooks/usePermissions";
import { useTablePageSelection } from "../../hooks/useTablePageSelection";
import type { TicketVerdictResponse } from "../../types/api";
import { catalogStatusTags } from "./catalog/catalogModel";
import { useTicketCatalogActions, type CatalogCopy } from "./catalog/useTicketCatalogActions";
import { useVeredictoCatalog } from "./veredictos/useVeredictoCatalog";
import { VeredictoTable } from "./veredictos/VeredictoTable";
import { VeredictoModal } from "./VeredictoModal";

const VEREDICTO_COPY: CatalogCopy = {
  singular: "veredicto",
  plural: "veredictos",
  reactivated: "Volverán a ofrecerse al marcar tickets como solucionados.",
  offeredWhen: "al marcar tickets como solucionados",
};

/** Gestión del catálogo de veredictos para tickets solucionados. */
export function VeredictosPage() {
  // Viendo otra región (supervisión) nadie administra: es de solo lectura.
  const { isAdmin } = usePermissions();
  const catalog = useVeredictoCatalog();
  const { rows, data, error, listLoading, counts } = catalog;

  const { selectedIds, pageState, togglePage, toggleSelect, clearSelection } = useTablePageSelection(catalog.pageIds);
  const actions = useTicketCatalogActions<TicketVerdictResponse>({
    api: ticketVerdictsApi,
    copy: VEREDICTO_COPY,
    receiptKey: "veredictos-action",
    selectedIds,
    clearSelection,
    refresh: catalog.refresh,
  });

  const tags = counts ? catalogStatusTags(counts, VEREDICTO_COPY.singular, VEREDICTO_COPY.plural) : null;

  return (
    <div className="flex h-full flex-col">
      <ModuleHeader
        title="Veredictos"
        summary={
          <StatusTagSummary
            tags={tags}
            active={catalog.status}
            onSelect={catalog.selectStatus}
            loadingLabel="Cargando los veredictos…"
            loadingTextClass="text-zinc-400"
          />
        }
        action={
          isAdmin && (
            <Button size="sm" onClick={() => actions.setModal("nuevo")}>
              <Plus className="h-[15px] w-[15px]" />
              Nuevo veredicto
            </Button>
          )
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
        <ListPanel
          selection={
            isAdmin && selectedIds.size > 0
              ? {
                  count: selectedIds.size,
                  pageState,
                  busy: actions.bulkBusy,
                  onTogglePage: togglePage,
                  onClear: clearSelection,
                  actions: actions.bulkActions,
                }
              : undefined
          }
          toolbar={
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput
                value={catalog.search}
                onChange={catalog.setSearch}
                placeholder="Buscar por veredicto…"
                className="w-[260px] sm:w-[280px]"
              />
              {catalog.search && <ClearFiltersButton title="Limpiar búsqueda" onClick={() => catalog.setSearch("")} />}
            </div>
          }
          footer={
            data !== null && data.total > 0 ? (
              <Pagination
                loading={listLoading}
                page={data.page}
                pageSize={data.pageSize}
                total={data.total}
                totalPages={data.totalPages}
                onPageChange={catalog.setPage}
                onPageSizeChange={catalog.setPageSize}
                noun="veredictos"
              />
            ) : undefined
          }
        >
          {listLoading ? (
            error === null && <TableSkeleton rows={catalog.pageSize} columns={isAdmin ? 6 : 5} />
          ) : rows.length === 0 ? (
            <ListEmptyState
              icon={Gavel}
              isFiltered={catalog.isFiltered}
              filteredTitle="Ningún veredicto coincide con este filtro o búsqueda."
              onClearFilters={catalog.clearFilters}
              emptyTitle="Todavía no hay veredictos en el catálogo."
              emptyDescription="Los veredictos cierran tickets con una resolución estandarizada para reportes y seguimiento."
            />
          ) : (
            <VeredictoTable
              rows={rows}
              isAdmin={isAdmin}
              pageState={pageState}
              onTogglePage={togglePage}
              selectedIds={selectedIds}
              onToggleSelect={toggleSelect}
              busyId={actions.busyId}
              bulkBusy={actions.bulkBusy}
              onEdit={actions.setModal}
              onToggleActive={actions.askToggleActive}
              onDelete={actions.askDelete}
            />
          )}
        </ListPanel>
      </div>

      {actions.dialog}

      {actions.modal !== null && (
        <VeredictoModal
          verdict={actions.modal === "nuevo" ? undefined : actions.modal}
          onClose={() => actions.setModal(null)}
          onSaved={catalog.refresh}
        />
      )}
    </div>
  );
}
