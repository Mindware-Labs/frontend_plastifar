import { Building2, UserCog } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { ListPanel } from "../../components/ui/ListPanel";
import { ServerPagination } from "../../components/ui/ServerPagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useReceipts } from "../../context/useReceipts";
import { useCatalogActions } from "../../hooks/useCatalogActions";
import { usePermissions } from "../../hooks/usePermissions";
import { useVisibleRowSelection } from "../../hooks/useVisibleRowSelection";
import type { Client } from "../../types/clients";
import { BulkReassignSalesRepModal } from "./BulkReassignSalesRepModal";
import { ClientModal } from "./ClientModal";
import { bulkReassignDetail, salesRepName } from "./list/clientListModel";
import { ClientsHeader } from "./list/ClientsHeader";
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

  return (
    <div>
      <ClientsHeader
        counts={directory.counts}
        chip={directory.chip}
        onSelectChip={directory.selectChip}
        canWrite={canWrite}
        onNewClient={() => setModal("nuevo")}
        onOpenDuplicates={() => navigate("/clientes/duplicados")}
      />

      {/* El reintento va en línea con su aviso para no empujar la tabla. */}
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

      {/* Criterios, tabla y pie en una sola superficie; la barra sigue visible mientras carga. */}
      <ListPanel
        selection={
          canWrite
            ? {
                count: selection.selected.length,
                pageState: selection.pageState,
                onTogglePage: selection.toggleAllOnPage,
                onClear: selection.clearSelection,
                actions: [
                  {
                    key: "reassign",
                    label: "Reasignar vendedor",
                    icon: <UserCog aria-hidden className="h-3.5 w-3.5 text-subtle" />,
                    onClick: () => setBulkReassigning(true),
                  },
                ],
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
            onOpen={(id) => navigate(`/clientes/${id}`)}
            onReassign={setReassigning}
            onEdit={setModal}
            onToggleActive={askToggle}
            onDelete={askDelete}
          />
        )}
      </ListPanel>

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
    </div>
  );
}
