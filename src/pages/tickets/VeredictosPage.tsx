import { Gavel, Plus } from "lucide-react";
import { ticketVerdictsApi } from "../../api/ticketVerdicts";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { StatusTagSummary } from "../../components/app/StatusTagSummary";
import { PhoneCardList } from "../../components/phone-list/PhoneCardList";
import { PhoneListControls } from "../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../components/phone-list/PhoneListShell";
import { Button } from "../../components/ui/Button";
import { ClearFiltersButton } from "../../components/ui/FilterDropdown";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermissions } from "../../hooks/usePermissions";
import { useTablePageSelection } from "../../hooks/useTablePageSelection";
import type { TicketVerdictResponse } from "../../types/api";
import { catalogStatusTags } from "./catalog/catalogModel";
import { useTicketCatalogActions, type CatalogCopy } from "./catalog/useTicketCatalogActions";
import { useVeredictoCatalog } from "./veredictos/useVeredictoCatalog";
import { VeredictoCard } from "./veredictos/VeredictoCard";
import { VeredictoTable } from "./veredictos/VeredictoTable";
import { VeredictoModal } from "./VeredictoModal";

const VEREDICTO_COPY: CatalogCopy = {
  singular: "veredicto",
  plural: "veredictos",
  reactivated: "Volverán a ofrecerse al marcar tickets como solucionados.",
  offeredWhen: "al marcar tickets como solucionados",
};

/** Gestión del catálogo de veredictos para tickets solucionados; en teléfono, tarjetas. */
export function VeredictosPage() {
  // Viendo otra región (supervisión) nadie administra: es de solo lectura.
  const { isAdmin } = usePermissions();
  const phone = useIsMobile(639);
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

  // En teléfono las etiquetas salen de la cabecera y bajan, altas para el dedo, sobre la lista.
  const summary = (
    <StatusTagSummary
      tags={tags}
      active={catalog.status}
      onSelect={catalog.selectStatus}
      loadingLabel="Cargando los veredictos…"
      loadingTextClass="text-zinc-400"
      touch={phone}
    />
  );
  const header = (
    <ModuleHeader
      title="Veredictos"
      summary={phone ? undefined : summary}
      action={
        !phone &&
        isAdmin && (
          <Button data-hotkey="create" size="sm" onClick={() => actions.setModal("nuevo")}>
            <Plus className="h-[15px] w-[15px]" />
            Nuevo veredicto
          </Button>
        )
      }
    />
  );
  const modal = actions.modal !== null && (
    <VeredictoModal
      verdict={actions.modal === "nuevo" ? undefined : actions.modal}
      onClose={() => actions.setModal(null)}
      onSaved={catalog.refresh}
    />
  );

  if (phone) {
    return (
      <>
        <PhoneListShell
          controls={
            // Sin más criterios que la búsqueda y el estado (las etiquetas), no hay panel de filtros.
            <PhoneListControls
              search={catalog.search}
              onSearch={catalog.setSearch}
              placeholder="Buscar veredictos…"
              selection={{
                count: isAdmin ? selectedIds.size : 0,
                pageState,
                busy: actions.bulkBusy,
                onTogglePage: togglePage,
                onClear: clearSelection,
                actions: actions.bulkActions,
              }}
              trailing={
                isAdmin ? (
                  <Button
                    data-hotkey="create"
                    type="button"
                    size="sm"
                    onClick={() => actions.setModal("nuevo")}
                    aria-label="Nuevo veredicto"
                    title="Nuevo veredicto"
                    className="!h-10 w-10 shrink-0 !px-0"
                  >
                    <Plus className="size-5" strokeWidth={2.5} />
                  </Button>
                ) : null
              }
            />
          }
          header={header}
          summary={summary}
        >
          <PhoneCardList
            rows={rows}
            data={data}
            loading={listLoading}
            hasError={error !== null}
            pageSize={catalog.pageSize}
            skeletonLabel="Cargando veredictos"
            hasCriteria={catalog.isFiltered}
            onClearCriteria={catalog.clearFilters}
            empty={{
              icon: Gavel,
              filteredTitle: "Ningún veredicto coincide con este filtro o búsqueda.",
              emptyTitle: "Todavía no hay veredictos en el catálogo.",
              emptyDescription: "Los veredictos cierran tickets con una resolución estandarizada para reportes y seguimiento.",
            }}
            noun="veredictos"
            nounSingular="veredicto"
            onPageChange={catalog.setPage}
            onPageSizeChange={catalog.setPageSize}
            renderCard={(verdict) => (
              <VeredictoCard
                key={verdict.id}
                verdict={verdict}
                isAdmin={isAdmin}
                checked={selectedIds.has(verdict.id)}
                busy={actions.busyId === verdict.id || actions.bulkBusy}
                onToggleSelect={toggleSelect}
                onEdit={actions.setModal}
                onToggleActive={actions.askToggleActive}
                onDelete={actions.askDelete}
              />
            )}
          />
        </PhoneListShell>

        {actions.dialog}
        {modal}
      </>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {header}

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
      {modal}
    </div>
  );
}
