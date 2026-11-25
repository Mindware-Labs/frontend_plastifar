import { useState } from "react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { useReceipts } from "../../context/useReceipts";
import { usePermissions } from "../../hooks/usePermissions";
import type { DepartmentResponse } from "../../types/api";
import { DepartmentModal } from "./DepartmentModal";
import { BulkSedeModal } from "./list/BulkSedeModal";
import { BulkSkippedModal } from "./list/BulkSkippedModal";
import { DepartmentsHeader } from "./list/DepartmentsHeader";
import { DepartmentsListBody } from "./list/DepartmentsListBody";
import { DepartmentsToolbar } from "./list/DepartmentsToolbar";
import { useDepartmentActions } from "./list/useDepartmentActions";
import { useDepartmentDirectory } from "./list/useDepartmentDirectory";
import { useDepartmentSelection } from "./list/useDepartmentSelection";

export function DepartmentsPage() {
  const { can } = usePermissions();
  const canWrite = can("settings.write");

  const [modal, setModal] = useState<"nuevo" | DepartmentResponse | null>(null);
  const receipts = useReceipts();

  const directory = useDepartmentDirectory();
  const { data, rows, listLoading, pageSize, page, setPage, refresh } = directory;
  const selection = useDepartmentSelection(
    rows,
    JSON.stringify([directory.search, directory.chip, directory.typeChip, directory.selectedSedeId]),
  );
  const actions = useDepartmentActions({
    selectedIds: selection.selectedIds,
    clearSelection: selection.clearSelection,
    refresh,
  });

  return (
    <div className="flex h-full flex-col">
      <DepartmentsHeader
        counts={directory.counts}
        chip={directory.chip}
        typeChip={directory.typeChip}
        onSetChip={directory.setChip}
        onSetTypeChip={directory.setTypeChip}
        canWrite={canWrite}
        newDisabled={actions.busyId !== null}
        onNew={() => setModal("nuevo")}
      />

      <div className="min-h-0 flex-1 overflow-y-auto pb-8">
        <ListPanel
          toolbar={
            <DepartmentsToolbar
              search={directory.search}
              onSearchChange={directory.setSearch}
              chip={directory.chip}
              typeChip={directory.typeChip}
              onTypeChange={directory.setTypeChip}
              selectedSedeId={directory.selectedSedeId}
              onSedeChange={directory.setSelectedSedeId}
              sedeOptions={directory.sedeOptions}
              onClearFilters={directory.clearFilters}
              selectedCount={selection.selectedIds.size}
              pageState={selection.pageState}
              bulkBusy={actions.bulkBusy}
              onTogglePage={selection.togglePage}
              onClearSelection={selection.clearSelection}
              onBulkActivate={actions.askBulkActivate}
              onBulkDeactivate={actions.askBulkDeactivate}
              onBulkSede={actions.openBulkSede}
              onBulkDelete={actions.askBulkDelete}
            />
          }
          footer={
            data && data.total > 0 && (
              <Pagination
                loading={listLoading}
                page={page}
                pageSize={pageSize}
                total={data.total}
                totalPages={data.totalPages}
                onPageChange={setPage}
                onPageSizeChange={directory.setPageSize}
                noun="departamentos"
                nounSingular="departamento"
              />
            )
          }
        >
          <DepartmentsListBody
            loading={listLoading}
            error={directory.error}
            pageSize={pageSize}
            isFiltering={directory.isFiltering}
            onRetry={refresh}
            onClearFilters={() => {
              directory.clearFilters();
              setPage(1);
            }}
            onNew={() => setModal("nuevo")}
            rows={rows}
            canWrite={canWrite}
            pageState={selection.pageState}
            selectedIds={selection.selectedIds}
            busyId={actions.busyId}
            onTogglePage={selection.togglePage}
            onToggleSelect={selection.toggleSelect}
            onEdit={setModal}
            onToggle={actions.askToggle}
            onDelete={actions.askDelete}
          />
        </ListPanel>
      </div>

      {actions.bulkSedeModalOpen && (
        <BulkSedeModal
          selectedCount={selection.selectedIds.size}
          busy={actions.bulkBusy}
          sedeId={actions.selectedBulkSedeId}
          options={directory.bulkSedeOptions}
          onSedeChange={actions.setSelectedBulkSedeId}
          onSave={actions.saveBulkSede}
          onClose={actions.closeBulkSede}
        />
      )}

      {modal !== null && (
        <DepartmentModal
          department={modal === "nuevo" ? undefined : modal}
          onClose={() => setModal(null)}
          onSaved={(name) => {
            const isEdit = modal !== "nuevo";
            receipts.done({
              action: isEdit ? "editar-departamento" : "crear-departamento",
              title: isEdit ? "Departamento actualizado" : "Departamento creado exitosamente",
              detail: name,
            });
            refresh();
          }}
        />
      )}

      {actions.confirmation && <ConfirmDialog {...actions.confirmation} onClose={actions.closeConfirmation} />}

      {actions.skippedReport && (
        <BulkSkippedModal
          deleted={actions.skippedReport.deleted}
          skipped={actions.skippedReport.skipped}
          onClose={actions.closeSkippedReport}
        />
      )}
    </div>
  );
}
