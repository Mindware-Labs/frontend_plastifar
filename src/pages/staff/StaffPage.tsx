import { LogOut, Plus, Users, UserX } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PhoneCardList } from "../../components/phone-list/PhoneCardList";
import { PhoneListControls } from "../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../components/phone-list/PhoneListShell";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog, type ConfirmDialogProps } from "../../components/ui/ConfirmDialog";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { ListPanel } from "../../components/ui/ListPanel";
import { ServerPagination } from "../../components/ui/ServerPagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/useAuth";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermissions } from "../../hooks/usePermissions";
import { useActionErrorReceipt } from "../../hooks/useNoticeReceipts";
import { useVisibleRowSelection } from "../../hooks/useVisibleRowSelection";
import type { StaffResponse } from "../../types/api";
import { StaffCard } from "./list/StaffCard";
import { StaffFiltersSheet, type StaffFiltersState } from "./list/StaffFiltersSheet";
import { StaffHeader, StaffSummary } from "./list/StaffHeader";
import { canManageStaff, DEFAULT_STAFF_SORT_VALUE } from "./list/staffListModel";
import { StaffTable } from "./list/StaffTable";
import { StaffToolbar } from "./list/StaffToolbar";
import { useStaffActions } from "./list/useStaffActions";
import { useStaffDepartments } from "./list/useStaffDepartments";
import { useStaffDirectory } from "./list/useStaffDirectory";
import { StaffModal } from "./StaffModal";

/** Personal con acceso al sistema: filtros en la URL, acciones por fila y cierre de sesiones o desactivación en lote. */
export function StaffPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  // Personal lo administra quien es administrador de verdad, también viendo otra región.
  const { staffAdmin: isAdmin } = usePermissions();
  const phone = useIsMobile(639);

  const { departments, options: departmentOptions, nameOf: departmentName } = useStaffDepartments();
  const [confirmation, setConfirmation] = useState<Omit<ConfirmDialogProps, "onClose"> | null>(null);
  // null = cerrado, "nuevo" = alta, un colaborador = edición de esa fila.
  const [modal, setModal] = useState<"nuevo" | StaffResponse | null>(null);
  /** Lo que falló en una acción en lote, dicho por nombre y no por conteo. */
  const [bulkError, setBulkError] = useState<string | null>(null);
  useActionErrorReceipt(bulkError, "staff-bulk");

  const directory = useStaffDirectory();
  const { rows, listLoading, error, refresh } = directory;
  const canManage = (member: StaffResponse) => canManageStaff(member, isAdmin, user?.staffId);
  // Solo se marca lo que se puede gestionar: la propia fila no, y sin permisos de administrador nada.
  const selection = useVisibleRowSelection({
    rows,
    selectable: rows.filter(canManage),
    escapeBlocked: modal !== null || confirmation !== null,
    onReset: () => setBulkError(null),
  });
  const actions = useStaffActions({
    setConfirmation,
    setBulkError,
    clearSelection: selection.clearSelection,
    refresh,
  });
  const { selected } = selection;
  const openMember = (id: number) => navigate(`/staff/${id}`);
  const bulkActions = [
    {
      key: "revoke",
      label: "Cerrar sesiones",
      icon: <LogOut aria-hidden className="h-3.5 w-3.5 text-faint" />,
      onClick: () => actions.askBulkRevokeSessions(selected),
    },
    ...(selected.some((member) => member.isActive)
      ? [
          {
            key: "deactivate",
            label: "Desactivar",
            icon: <UserX aria-hidden className="h-3.5 w-3.5 text-faint" />,
            onClick: () => actions.askBulkDeactivate(selected),
          },
        ]
      : []),
  ];

  // On phones the tags leave the header and drop, finger-sized, above the cards.
  const summary = (
    <StaffSummary counts={directory.counts} filter={directory.filter} onSelectFilter={directory.selectFilter} touch={phone} />
  );
  const header = (
    <StaffHeader summary={phone ? undefined : summary} canAdd={isAdmin} phone={phone} onAdd={() => setModal("nuevo")} />
  );
  const dialogs = (
    <>
      {confirmation && <ConfirmDialog {...confirmation} onClose={() => setConfirmation(null)} />}

      {modal !== null && (
        <StaffModal
          departments={departments}
          staff={modal === "nuevo" ? undefined : modal}
          onClose={() => setModal(null)}
          onSaved={refresh}
        />
      )}
    </>
  );

  if (phone) {
    const sheetActiveCount =
      (directory.departmentId !== "todos" ? 1 : 0) + (directory.sortValue !== DEFAULT_STAFF_SORT_VALUE ? 1 : 0);
    const filtersState: StaffFiltersState = {
      departmentId: directory.departmentId,
      setDepartmentParam: directory.setDepartmentParam,
      departmentOptions,
      sortValue: directory.sortValue,
      onSortChange: directory.changeSort,
      pageSize: directory.pageSize,
      setPageSize: directory.setPageSize,
      activeCount: sheetActiveCount,
      // Only what the sheet holds: the search and the status tags stay as they are.
      onClear: () => {
        directory.setDepartmentParam("todos");
        directory.changeSort(DEFAULT_STAFF_SORT_VALUE);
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
              placeholder="Buscar personal…"
              activeFilters={sheetActiveCount}
              renderFilters={(close) => <StaffFiltersSheet filters={filtersState} onClose={close} />}
              selection={{
                count: isAdmin ? selected.length : 0,
                pageState: selection.pageState,
                busy: actions.busyId !== null,
                onTogglePage: selection.toggleAllOnPage,
                onClear: selection.clearSelection,
                actions: bulkActions,
              }}
              trailing={
                isAdmin ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setModal("nuevo")}
                    aria-label="Agregar personal"
                    title="Agregar personal"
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
            // Same as the desktop panel: with stale rows on screen the load receipt reports the failure instead.
            listLoading && error !== null ? (
              <ErrorRetry className="mb-3" onRetry={refresh}>
                {error}
              </ErrorRetry>
            ) : null
          }
        >
          <PhoneCardList
            rows={rows}
            data={directory.data}
            loading={listLoading}
            hasError={error !== null}
            pageSize={directory.pageSize}
            skeletonLabel="Cargando el personal"
            hasCriteria={!directory.unfiltered}
            onClearCriteria={directory.clearFilters}
            empty={{
              icon: Users,
              filteredTitle: "Ningún colaborador coincide con este filtro o búsqueda.",
              emptyTitle: "Todavía no hay personal registrado.",
              emptyDescription: isAdmin
                ? "Da de alta al primero con el botón «+» de arriba."
                : "Cuando un administrador registre colaboradores, aparecerán aquí.",
            }}
            noun="colaboradores"
            nounSingular="colaborador"
            onPageChange={directory.setPage}
            onPageSizeChange={directory.setPageSize}
            renderCard={(member) => (
              <StaffCard
                key={member.id}
                member={member}
                isAdmin={isAdmin}
                manageable={canManage(member)}
                checked={selection.selectedIds.includes(member.id)}
                busy={actions.busyId === member.id}
                departmentName={departmentName(member.primaryDepartmentId)}
                onToggleSelect={selection.toggleSelection}
                onOpen={openMember}
                onEdit={setModal}
                onRevokeSessions={actions.askRevokeSessions}
                onDeactivate={actions.askDeactivate}
                onActivate={actions.askActivate}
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
          selection={
            isAdmin
              ? {
                  count: selected.length,
                  pageState: selection.pageState,
                  busy: actions.busyId !== null,
                  onTogglePage: selection.toggleAllOnPage,
                  onClear: selection.clearSelection,
                  actions: bulkActions,
                }
              : undefined
          }
          toolbar={<StaffToolbar directory={directory} departmentOptions={departmentOptions} />}
          footer={
            <ServerPagination
              data={directory.data}
              loading={listLoading}
              onPageChange={directory.setPage}
              onPageSizeChange={directory.setPageSize}
              noun="colaboradores"
            />
          }
        >
          {listLoading ? (
            error !== null ? (
              <ErrorRetry className="p-4" onRetry={refresh}>
                {error}
              </ErrorRetry>
            ) : (
              <TableSkeleton rows={directory.pageSize} columns={8} />
            )
          ) : rows.length === 0 ? (
            <EmptyResult
              icon={Users}
              message={
                directory.unfiltered
                  ? "Todavía no hay personal registrado."
                  : "Ningún colaborador coincide con este filtro o búsqueda."
              }
              onClear={directory.unfiltered ? undefined : directory.clearFilters}
            />
          ) : (
            <StaffTable
              rows={rows}
              isAdmin={isAdmin}
              canManage={canManage}
              sortOf={directory.sortOf}
              pageState={selection.pageState}
              onTogglePage={selection.toggleAllOnPage}
              selectedIds={selection.selectedIds}
              onToggleSelect={selection.toggleSelection}
              busyId={actions.busyId}
              departmentName={departmentName}
              onOpen={openMember}
              onEdit={setModal}
              onRevokeSessions={actions.askRevokeSessions}
              onDeactivate={actions.askDeactivate}
              onActivate={actions.askActivate}
              onDelete={actions.askDelete}
            />
          )}
        </ListPanel>
      </div>

      {dialogs}
    </div>
  );
}
