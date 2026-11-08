import { Plus, Tag } from "lucide-react";
import { ModuleHeader } from "../../components/app/ModuleHeader";
import { StatusTagSummary } from "../../components/app/StatusTagSummary";
import { Button } from "../../components/ui/Button";
import { ListEmptyState } from "../../components/ui/ListEmptyState";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/useAuth";
import { useTablePageSelection } from "../../hooks/useTablePageSelection";
import { departmentPaths } from "../../lib/departments";
import { MotivoModal } from "./MotivoModal";
import { MotivoListToolbar } from "./motivos/MotivoListToolbar";
import { isFilteredList, MOTIVO_STATUS_TAGS } from "./motivos/motivoListModel";
import { MotivoTable } from "./motivos/MotivoTable";
import { useMotivoActions } from "./motivos/useMotivoActions";
import { useMotivoCatalog } from "./motivos/useMotivoCatalog";

/** Gestión del catálogo de motivos y departamentos asociados. */
export function MotivosPage() {
  const { user } = useAuth();
  const isAdmin = Boolean(user?.isAdmin);
  const catalog = useMotivoCatalog();
  const { rows, data, error, listLoading, counts, filters } = catalog;

  const { selectedIds, pageState, togglePage, toggleSelect, clearSelection } = useTablePageSelection(catalog.pageIds);
  const actions = useMotivoActions({ selectedIds, clearSelection, refresh: catalog.refresh });

  const tags = counts
    ? MOTIVO_STATUS_TAGS.map((t) => {
        const count = counts[t.countKey];
        return {
          key: t.key,
          label: count === 1 ? t.singular : t.plural,
          count,
          tone: t.tone,
          dot: t.dot,
          title: t.title,
        };
      })
    : null;

  return (
    <div className="flex h-full flex-col">
      <ModuleHeader
        title="Motivos"
        summary={
          <StatusTagSummary
            tags={tags}
            active={filters.status}
            onSelect={catalog.selectStatus}
            loadingLabel="Cargando los motivos…"
            loadingTextClass="text-zinc-400"
          />
        }
        action={
          isAdmin && (
            <Button size="sm" onClick={() => actions.setModal("nuevo")}>
              <Plus className="h-[15px] w-[15px]" />
              Nuevo motivo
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
              isFiltered={isFilteredList(filters, catalog.debouncedSearch)}
              filteredTitle="Ningún motivo coincide con este filtro o búsqueda."
              onClearFilters={catalog.clearAllFilters}
              emptyTitle="Todavía no hay motivos en el catálogo."
              emptyDescription="Los motivos clasifican los tickets y sugieren el formulario a usar en cada caso."
            />
          ) : (
            <MotivoTable
              rows={rows}
              isAdmin={isAdmin}
              departmentPathById={departmentPaths(catalog.departments)}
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
        <MotivoModal
          topic={actions.modal === "nuevo" ? undefined : actions.modal}
          departments={catalog.departments}
          onClose={() => actions.setModal(null)}
          onSaved={catalog.refresh}
        />
      )}
    </div>
  );
}
