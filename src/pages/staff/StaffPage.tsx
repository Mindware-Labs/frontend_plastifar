import { LogOut, Users, UserX } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ConfirmDialog, type ConfirmDialogProps } from "../../components/ui/ConfirmDialog";
import { EmptyResult } from "../../components/ui/EmptyResult";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { ListPanel } from "../../components/ui/ListPanel";
import { ServerPagination } from "../../components/ui/ServerPagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/useAuth";
import { usePermissions } from "../../hooks/usePermissions";
import { useActionErrorReceipt } from "../../hooks/useNoticeReceipts";
import { useVisibleRowSelection } from "../../hooks/useVisibleRowSelection";
import type { StaffResponse } from "../../types/api";
import { StaffHeader } from "./list/StaffHeader";
import { canManageStaff } from "./list/staffListModel";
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

  return (
    <div className="flex h-full flex-col">
      <StaffHeader
        counts={directory.counts}
        filter={directory.filter}
        onSelectFilter={directory.selectFilter}
        canAdd={isAdmin}
        onAdd={() => setModal("nuevo")}
      />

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
                  actions: [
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
                  ],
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
              onOpen={(id) => navigate(`/staff/${id}`)}
              onEdit={setModal}
              onRevokeSessions={actions.askRevokeSessions}
              onDeactivate={actions.askDeactivate}
              onActivate={actions.askActivate}
              onDelete={actions.askDelete}
            />
          )}
        </ListPanel>
      </div>

      {confirmation && <ConfirmDialog {...confirmation} onClose={() => setConfirmation(null)} />}

      {modal !== null && (
        <StaffModal
          departments={departments}
          staff={modal === "nuevo" ? undefined : modal}
          onClose={() => setModal(null)}
          onSaved={refresh}
        />
      )}
    </div>
  );
}
