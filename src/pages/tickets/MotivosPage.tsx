import { Plus, Tag } from "lucide-react";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { StatusTagSummary } from "../../components/app/StatusTagSummary";
import { PhoneCardList } from "../../components/phone-list/PhoneCardList";
import { PhoneListControls } from "../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../components/phone-list/PhoneListShell";
import { Button } from "../../components/ui/Button";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermissions } from "../../hooks/usePermissions";
import { useTablePageSelection } from "../../hooks/useTablePageSelection";
import { ticketTopicsApi } from "../../api/ticketTopics";
import { departmentPaths } from "../../lib/departments";
import type { TicketTopicResponse } from "../../types/api";
import { catalogStatusTags } from "./catalog/catalogModel";
import { useTicketCatalogActions, type CatalogCopy } from "./catalog/useTicketCatalogActions";
import { MotivoModal } from "./MotivoModal";
import { MotivoCard } from "./motivos/MotivoCard";
import { MotivoFiltersSheet } from "./motivos/MotivoFiltersSheet";
import { MotivoListToolbar } from "./motivos/MotivoListToolbar";
import { isFilteredList } from "./motivos/motivoListModel";
import { MotivoTable } from "./motivos/MotivoTable";
import { useMotivoCatalog } from "./motivos/useMotivoCatalog";

const MOTIVO_COPY: CatalogCopy = {
  singular: "motivo",
  plural: "motivos",
  reactivated: "Volverán a ofrecerse al crear o clasificar tickets.",
  offeredWhen: "al crear tickets",
};

/** Gestión del catálogo de motivos y departamentos asociados; en teléfono, tarjetas. */
export function MotivosPage() {
  // Viendo otra región (supervisión) nadie administra: es de solo lectura.
  const { isAdmin } = usePermissions();
  const phone = useIsMobile(639);
  const catalog = useMotivoCatalog();
  const { rows, data, error, listLoading, counts, filters } = catalog;

  const { selectedIds, pageState, togglePage, toggleSelect, clearSelection } = useTablePageSelection(catalog.pageIds);
  const actions = useTicketCatalogActions<TicketTopicResponse>({
    api: ticketTopicsApi,
    copy: MOTIVO_COPY,
    receiptKey: "motivos-action",
    selectedIds,
    clearSelection,
    refresh: catalog.refresh,
  });

  const tags = counts ? catalogStatusTags(counts, MOTIVO_COPY.singular, MOTIVO_COPY.plural) : null;
  const departmentPathById = departmentPaths(catalog.departments);
  const hasCriteria = isFilteredList(filters, catalog.debouncedSearch);

  // En teléfono las etiquetas salen de la cabecera y bajan, altas para el dedo, sobre la lista.
  const summary = (
    <StatusTagSummary
      tags={tags}
      active={filters.status}
      onSelect={catalog.selectStatus}
      loadingLabel="Cargando los motivos…"
      loadingTextClass="text-zinc-400"
      touch={phone}
    />
  );
  const header = (
    <ModuleHeader
      title="Motivos"
      summary={phone ? undefined : summary}
      action={
        !phone &&
        isAdmin && (
          <Button data-hotkey="create" size="sm" onClick={() => actions.setModal("nuevo")}>
            <Plus className="h-[15px] w-[15px]" />
            Nuevo motivo
          </Button>
        )
      }
    />
  );
  const modal = actions.modal !== null && (
    <MotivoModal
      topic={actions.modal === "nuevo" ? undefined : actions.modal}
      departments={catalog.departments}
      onClose={() => actions.setModal(null)}
      onSaved={catalog.refresh}
    />
  );

  if (phone) {
    return (
      <>
        <PhoneListShell
          controls={
            <PhoneListControls
              search={filters.search}
              onSearch={catalog.setSearch}
              placeholder="Buscar motivos…"
              activeFilters={catalog.sheetActiveCount}
              renderFilters={(close) => <MotivoFiltersSheet catalog={catalog} onClose={close} />}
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
                    aria-label="Nuevo motivo"
                    title="Nuevo motivo"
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
            pageSize={filters.pageSize}
            skeletonLabel="Cargando motivos"
            hasCriteria={hasCriteria}
            onClearCriteria={catalog.clearAllFilters}
            empty={{
              icon: Tag,
              filteredTitle: "Ningún motivo coincide con este filtro o búsqueda.",
              emptyTitle: "Todavía no hay motivos en el catálogo.",
              emptyDescription: "Los motivos clasifican los tickets y sugieren el formulario a usar en cada caso.",
            }}
            noun="motivos"
            nounSingular="motivo"
            onPageChange={catalog.setPage}
            onPageSizeChange={catalog.setPageSize}
            renderCard={(topic) => (
              <MotivoCard
                key={topic.id}
                topic={topic}
                isAdmin={isAdmin}
                departmentPath={
                  topic.defaultDepartmentId == null
                    ? null
                    : (departmentPathById.get(topic.defaultDepartmentId) ?? topic.defaultDepartmentName ?? null)
                }
                checked={selectedIds.has(topic.id)}
                busy={actions.busyId === topic.id || actions.bulkBusy}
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
          toolbar={<MotivoListToolbar catalog={catalog} />}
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
                noun="motivos"
              />
            ) : undefined
          }
        >
          {listLoading ? (
            error === null && <TableSkeleton rows={filters.pageSize} columns={isAdmin ? 8 : 7} />
          ) : rows.length === 0 ? (
            <ListEmptyState
              icon={Tag}
              isFiltered={hasCriteria}
              filteredTitle="Ningún motivo coincide con este filtro o búsqueda."
              onClearFilters={catalog.clearAllFilters}
              emptyTitle="Todavía no hay motivos en el catálogo."
              emptyDescription="Los motivos clasifican los tickets y sugieren el formulario a usar en cada caso."
            />
          ) : (
            <MotivoTable
              rows={rows}
              isAdmin={isAdmin}
              departmentPathById={departmentPathById}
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
