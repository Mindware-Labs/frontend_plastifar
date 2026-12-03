import { Building2, Plus } from "lucide-react";
import { useState } from "react";
import { PhoneCardList } from "../../components/phone-list/PhoneCardList";
import { PhoneListControls } from "../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../components/phone-list/PhoneListShell";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { useReceipts } from "../../context/useReceipts";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermissions } from "../../hooks/usePermissions";
import { ancestorsOf } from "../../lib/departments";
import type { DepartmentResponse } from "../../types/api";
import { DepartmentModal } from "./DepartmentModal";
import { BulkSedeModal } from "./list/BulkSedeModal";
import { BulkSkippedModal } from "./list/BulkSkippedModal";
import { DepartmentCard } from "./list/DepartmentCard";
import { departmentBulkActions } from "./list/departmentListOptions";
import { DepartmentsFiltersSheet, type DepartmentsFiltersState } from "./list/DepartmentsFiltersSheet";
import { DepartmentsHeader, DepartmentsSummary } from "./list/DepartmentsHeader";
import { DepartmentsListBody } from "./list/DepartmentsListBody";
import { DepartmentsToolbar } from "./list/DepartmentsToolbar";
import { useDepartmentActions } from "./list/useDepartmentActions";
import { useDepartmentDirectory } from "./list/useDepartmentDirectory";
import { useDepartmentSelection } from "./list/useDepartmentSelection";

/**
 * Depth in the department tree. The registered hierarchy knows every level; when it was never
 * loaded, a department with a parent is at least one level down.
 */
function depthOf(department: DepartmentResponse): number {
  const registered = ancestorsOf(department.id).length - 1;
  return Math.max(registered, department.parentId != null ? 1 : 0);
}

/** Department catalog; on phones, cards that keep the hierarchy readable. */
export function DepartmentsPage() {
  const { can } = usePermissions();
  const canWrite = can("departments.write") || can("settings.write");
  const phone = useIsMobile(639);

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

  const clearCriteria = () => {
    directory.clearFilters();
    setPage(1);
  };

  // On phones the tags leave the header and drop, finger-sized, above the cards.
  const summary = (
    <DepartmentsSummary
      counts={directory.counts}
      chip={directory.chip}
      typeChip={directory.typeChip}
      onSetChip={directory.setChip}
      onSetTypeChip={directory.setTypeChip}
      touch={phone}
    />
  );
  const header = (
    <DepartmentsHeader
      summary={phone ? undefined : summary}
      canWrite={canWrite}
      newDisabled={actions.busyId !== null}
      phone={phone}
      onNew={() => setModal("nuevo")}
    />
  );
  const dialogs = (
    <>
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
    </>
  );

  if (phone) {
    const sheetActiveCount =
      (directory.typeChip !== "todos" ? 1 : 0) + (directory.selectedSedeId !== "todas" ? 1 : 0);
    const filtersState: DepartmentsFiltersState = {
      typeChip: directory.typeChip,
      onTypeChange: directory.setTypeChip,
      selectedSedeId: directory.selectedSedeId,
      onSedeChange: directory.setSelectedSedeId,
      sedeOptions: directory.sedeOptions,
      pageSize,
      setPageSize: directory.setPageSize,
      activeCount: sheetActiveCount,
      // Only what the sheet holds: the search and the status tags stay as they are.
      onClear: () => {
        directory.setTypeChip("todos");
        directory.setSelectedSedeId("todas");
      },
      total: data?.total,
    };
    const nameById = new Map(rows.map((row) => [row.id, row.name]));

    return (
      <>
        <PhoneListShell
          controls={
            <PhoneListControls
              search={directory.search}
              onSearch={directory.setSearch}
              placeholder="Buscar departamentos…"
              activeFilters={sheetActiveCount}
              renderFilters={(close) => <DepartmentsFiltersSheet filters={filtersState} onClose={close} />}
              selection={{
                count: canWrite ? selection.selectedIds.size : 0,
                pageState: selection.pageState,
                busy: actions.bulkBusy,
                onTogglePage: selection.togglePage,
                onClear: selection.clearSelection,
                actions: departmentBulkActions({
                  onActivate: actions.askBulkActivate,
                  onDeactivate: actions.askBulkDeactivate,
                  onSede: actions.openBulkSede,
                  onDelete: actions.askBulkDelete,
                }),
              }}
              trailing={
                canWrite ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setModal("nuevo")}
                    disabled={actions.busyId !== null}
                    aria-label="Nuevo departamento"
                    title="Nuevo departamento"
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
          notices={
            // With stale cards on screen the load receipt reports the failure instead.
            listLoading && directory.error !== null ? (
              <ErrorRetry className="mb-3" onRetry={refresh}>
                {directory.error}
              </ErrorRetry>
            ) : null
          }
        >
          <PhoneCardList
            rows={rows}
            data={data}
            loading={listLoading}
            hasError={directory.error !== null}
            pageSize={pageSize}
            skeletonLabel="Cargando los departamentos"
            hasCriteria={directory.isFiltering}
            onClearCriteria={clearCriteria}
            empty={{
              icon: Building2,
              filteredTitle: "Ningún departamento coincide con este filtro o búsqueda.",
              emptyTitle: "Todavía no hay ningún departamento registrado.",
              emptyDescription: canWrite
                ? "Registra el primero con el botón «+» de arriba."
                : "Cuando se registren departamentos, aparecerán aquí.",
            }}
            noun="departamentos"
            nounSingular="departamento"
            onPageChange={setPage}
            onPageSizeChange={directory.setPageSize}
            renderCard={(department) => (
              <DepartmentCard
                key={department.id}
                department={department}
                depth={depthOf(department)}
                parentName={department.parentId != null ? (nameById.get(department.parentId) ?? null) : null}
                canWrite={canWrite}
                checked={selection.selectedIds.has(department.id)}
                busy={actions.busyId === department.id || actions.bulkBusy}
                onToggleSelect={selection.toggleSelect}
                onEdit={setModal}
                onToggle={actions.askToggle}
                onDelete={actions.askDelete}
              />
            )}
          />
        </PhoneListShell>
        {dialogs}
      </>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {header}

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
            onClearFilters={clearCriteria}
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

      {dialogs}
    </div>
  );
}
