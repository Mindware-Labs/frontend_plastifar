import { Building2, Plus, UserCog } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PhoneCardList } from "../../components/phone-list/PhoneCardList";
import { PhoneListControls } from "../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../components/phone-list/PhoneListShell";
import { Button } from "../../components/ui/Button";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { ListPanel } from "../../components/ui/ListPanel";
import { ServerPagination } from "../../components/ui/ServerPagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useReceipts } from "../../context/useReceipts";
import { useCatalogActions } from "../../hooks/useCatalogActions";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermissions } from "../../hooks/usePermissions";
import { useVisibleRowSelection } from "../../hooks/useVisibleRowSelection";
import type { Client } from "../../types/clients";
import { BulkReassignSalesRepModal } from "./BulkReassignSalesRepModal";
import { ClientModal } from "./ClientModal";
import { ClientCard } from "./list/ClientCard";
import { ClientFiltersSheet, type ClientFiltersState } from "./list/ClientFiltersSheet";
import { bulkReassignDetail, DEFAULT_CLIENT_SORT_VALUE, salesRepName } from "./list/clientListModel";
import { ClientsHeader, ClientsSummary } from "./list/ClientsHeader";
import { ClientsTable } from "./list/ClientsTable";
import { ClientsToolbar } from "./list/ClientsToolbar";
import { useClientDirectory } from "./list/useClientDirectory";
import { useClientRowActions } from "./list/useClientRowActions";
import { useSalesReps } from "./list/useSalesReps";
import { ReassignSalesRepModal } from "./ReassignSalesRepModal";

/** Directorio de clientes con filtros en la URL, acciones por fila y reasignación de vendedor en lote. */
export function ClientsPage() {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const receipts = useReceipts();
  const canWrite = can("clients.write");
  const phone = useIsMobile(639);

  const { salesReps, referenceError, reload: reloadSalesReps } = useSalesReps();
  const { modal, setModal, busyId, confirm, dialog } = useCatalogActions<Client>();
  const [reassigning, setReassigning] = useState<Client | null>(null);
  const [bulkReassigning, setBulkReassigning] = useState(false);

  const directory = useClientDirectory();
  const { rows, listLoading, error, refresh } = directory;
  // RF-C7: el lote es solo la página visible; la API pide ids explícitos y traer todos los filtrados sería una consulta sin tope.
  const selection = useVisibleRowSelection({
    rows,
    escapeBlocked: bulkReassigning || modal !== null || reassigning !== null || dialog !== null,
  });
  const { askToggle, askDelete } = useClientRowActions({ confirm, refresh });
  const repLabel = (id: number | null) => salesRepName(salesReps, id);

  const openClient = (id: number) => navigate(`/clientes/${id}`);
  const bulkActions = [
    {
      key: "reassign",
      label: "Reasignar vendedor",
      icon: <UserCog aria-hidden className="h-3.5 w-3.5 text-subtle" />,
      onClick: () => setBulkReassigning(true),
    },
  ];

  // On phones the tags leave the header and drop, finger-sized, above the cards.
  const summary = (
    <ClientsSummary counts={directory.counts} chip={directory.chip} onSelectChip={directory.selectChip} touch={phone} />
  );
  const header = (
    <ClientsHeader
      summary={phone ? undefined : summary}
      canWrite={canWrite}
      phone={phone}
      onNewClient={() => setModal("nuevo")}
      onOpenDuplicates={() => navigate("/clientes/duplicados")}
    />
  );
  // The retry sits inline with its notice so it does not push the list down.
  const notices = (
    <>
      {referenceError !== null && (
        <ErrorRetry className="mb-3" onRetry={() => void reloadSalesReps()}>
          {referenceError}
        </ErrorRetry>
      )}

      {error && (
        <ErrorRetry className="mb-3" onRetry={refresh}>
          {error}
        </ErrorRetry>
      )}
    </>
  );
  const dialogs = (
    <>
      {modal !== null && (
        <ClientModal
          client={modal === "nuevo" ? undefined : modal}
          onClose={() => setModal(null)}
          onSaved={(savedClient) => {
            const isEdit = modal !== "nuevo";
            receipts.done({
              action: isEdit ? "editar-cliente" : "crear-cliente",
              title: isEdit ? "Cliente actualizado" : "Cliente creado exitosamente",
              detail: `${savedClient.name} (${savedClient.code})`,
            });
            refresh();
          }}
        />
      )}

      {reassigning && (
        <ReassignSalesRepModal
          client={reassigning}
          onClose={() => setReassigning(null)}
          onSaved={() => {
            receipts.done({
              action: "reasignar-vendedor",
              title: "Vendedor reasignado",
              detail: `Se actualizó el vendedor de ${reassigning.name}`,
            });
            refresh();
          }}
        />
      )}

      {bulkReassigning && (
        <BulkReassignSalesRepModal
          clients={selection.selected}
          onClose={() => setBulkReassigning(false)}
          onSaved={() => {
            receipts.done({
              action: "reasignar-vendedor-lote",
              title: "Vendedores reasignados",
              detail: bulkReassignDetail(selection.selected.length),
            });
            selection.clearSelection();
            refresh();
          }}
        />
      )}

      {dialog}
    </>
  );

  if (phone) {
    const sheetActiveCount =
      (directory.salesRepId !== "todos" ? 1 : 0) +
      (directory.type !== "todos" ? 1 : 0) +
      (directory.focus !== "todos" ? 1 : 0) +
      (directory.sortValue !== DEFAULT_CLIENT_SORT_VALUE ? 1 : 0);
    const filtersState: ClientFiltersState = {
      salesRepId: directory.salesRepId,
      setSalesRepId: directory.setSalesRepId,
      salesRepLabel: directory.salesRepId === "todos" ? null : repLabel(Number(directory.salesRepId)),
      type: directory.type,
      setType: directory.setType,
      focus: directory.focus,
      onFocusChange: directory.changeFocus,
      sortValue: directory.sortValue,
      onSortChange: directory.changeSort,
      pageSize: directory.pageSize,
      setPageSize: directory.setPageSize,
      activeCount: sheetActiveCount,
      // Only what the sheet holds: the search and the status tags stay as they are.
      onClear: () => {
        directory.setSalesRepId("todos");
        directory.setType("todos");
        directory.changeFocus("todos");
        directory.changeSort(DEFAULT_CLIENT_SORT_VALUE);
      },
      total: directory.data?.total,
    };

    return (
      <>
        <PhoneListShell
          controls={
            <PhoneListControls
              search={directory.search}
              onSearch={directory.setSearch}
              placeholder="Buscar clientes…"
              activeFilters={sheetActiveCount}
              renderFilters={(close) => <ClientFiltersSheet filters={filtersState} onClose={close} />}
              selection={{
                count: canWrite ? selection.selected.length : 0,
                pageState: selection.pageState,
                busy: false,
                onTogglePage: selection.toggleAllOnPage,
                onClear: selection.clearSelection,
                actions: bulkActions,
              }}
              trailing={
                canWrite ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setModal("nuevo")}
                    aria-label="Nuevo cliente"
                    title="Nuevo cliente"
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
          notices={notices}
        >
          <PhoneCardList
            rows={rows}
            data={directory.data}
            loading={listLoading}
            hasError={error !== null}
            pageSize={directory.pageSize}
            skeletonLabel="Cargando clientes"
            hasCriteria={!directory.unfiltered}
            onClearCriteria={directory.clearFilters}
            empty={{
              icon: Building2,
              filteredTitle: "Ningún cliente coincide con este filtro o búsqueda.",
              emptyTitle: "Todavía no hay clientes registrados.",
              emptyDescription: "Da de alta el primero con el botón «+» de arriba.",
            }}
            noun="clientes"
            nounSingular="cliente"
            onPageChange={directory.setPage}
            onPageSizeChange={directory.setPageSize}
            renderCard={(client) => (
              <ClientCard
                key={client.id}
                client={client}
                canWrite={canWrite}
                checked={selection.selectedIds.includes(client.id)}
                busy={busyId === client.id}
                salesRepName={repLabel(client.salesRepStaffId)}
                onToggleSelect={selection.toggleSelection}
                onOpen={openClient}
                onReassign={setReassigning}
                onEdit={setModal}
                onToggleActive={askToggle}
                onDelete={askDelete}
              />
            )}
          />
        </PhoneListShell>
        {dialogs}
      </>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {header}

      {notices}

      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
        {/* Criterios, tabla y pie en una sola superficie; la barra sigue visible mientras carga. */}
        <ListPanel
          selection={
            canWrite
              ? {
                  count: selection.selected.length,
                  pageState: selection.pageState,
                  onTogglePage: selection.toggleAllOnPage,
                  onClear: selection.clearSelection,
                  actions: bulkActions,
                }
              : undefined
          }
          toolbar={<ClientsToolbar directory={directory} salesRepLabel={repLabel} />}
          footer={
            <ServerPagination
              data={directory.data}
              loading={listLoading}
              onPageChange={directory.setPage}
              onPageSizeChange={directory.setPageSize}
              noun="clientes"
            />
          }
        >
          {/* Con error de carga no se muestra el esqueleto. */}
          {listLoading ? (
            error === null && <TableSkeleton rows={directory.pageSize} columns={9} />
          ) : rows.length === 0 ? (
            <EmptyResult
              icon={Building2}
              message={
                directory.unfiltered
                  ? "Todavía no hay clientes registrados."
                  : "Ningún cliente coincide con este filtro o búsqueda."
              }
              onClear={directory.unfiltered ? undefined : directory.clearFilters}
            />
          ) : (
            <ClientsTable
              rows={rows}
              canWrite={canWrite}
              sortOf={directory.sortOf}
              pageState={selection.pageState}
              onTogglePage={selection.toggleAllOnPage}
              selectedIds={selection.selectedIds}
              onToggleSelect={selection.toggleSelection}
              busyId={busyId}
              salesRepLabel={repLabel}
              onOpen={openClient}
              onReassign={setReassigning}
              onEdit={setModal}
              onToggleActive={askToggle}
              onDelete={askDelete}
            />
          )}
        </ListPanel>
      </div>

      {dialogs}
    </div>
  );
}
