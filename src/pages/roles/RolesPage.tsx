import { Ban, CheckCircle2, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/useAuth";
import { usePermissions } from "../../hooks/usePermissions";
import { useTablePageSelection } from "../../hooks/useTablePageSelection";
import type { RoleResponse } from "../../types/api";
import { PermissionsView } from "../permissions/PermissionsPage";
import { RoleModal } from "./RoleModal";
import { RolePermissionsDrawer } from "./RolePermissionsDrawer";
import { RolesHeader } from "./list/RolesHeader";
import { RolesTable } from "./list/RolesTable";
import { RolesTabSwitcher, type RolesTab } from "./list/RolesTabSwitcher";
import { useRoleActions } from "./list/useRoleActions";
import { useRoleDirectory } from "./list/useRoleDirectory";
import { useRolePermissionsCatalog } from "./list/useRolePermissionsCatalog";

export function RolesPage() {
  const { user } = useAuth();
  // Fuera de la región madre, o viendo otra, los roles se consultan; crearlos y editarlos es de RD (D10).
  const { rolesManagedByParent } = usePermissions();
  const isAdmin = Boolean(user?.isAdmin) && !rolesManagedByParent;

  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab: RolesTab = searchParams.get("tab") === "permisos" ? "permisos" : "roles";

  function setTab(nextTab: RolesTab) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextTab === "permisos") {
          next.set("tab", "permisos");
        } else {
          next.delete("tab");
        }
        return next;
      },
      { replace: true },
    );
  }

  // null = cerrado, "nuevo" = alta, un RoleResponse = edicion de esa fila.
  const [modal, setModal] = useState<"nuevo" | RoleResponse | null>(null);

  // Drawer lateral para ver y editar permisos del rol seleccionado
  const [permissionDrawerRole, setPermissionDrawerRole] = useState<RoleResponse | null>(null);

  const { matrix, setMatrix, matrixError, loadMatrix } = useRolePermissionsCatalog();

  const {
    search,
    setSearch,
    filter,
    setFilter,
    pageSize,
    setPageSize,
    data,
    error,
    setPage,
    refresh,
    listLoading,
    rows,
    counts,
    unfiltered,
  } = useRoleDirectory();

  const selectablePageIds = useMemo(
    () => rows.filter((role) => !role.isSystem).map((role) => role.id),
    [rows],
  );
  const { selectedIds, pageState, togglePage, toggleSelect, clearSelection } =
    useTablePageSelection(selectablePageIds, JSON.stringify([search, filter]));

  const {
    busyId,
    bulkBusy,
    receipts,
    confirmation,
    setConfirmation,
    askBulkActivate,
    askBulkDeactivate,
    askBulkDelete,
    askDelete,
  } = useRoleActions({ selectedIds, clearSelection, refresh });

  const tabSwitcher = <RolesTabSwitcher currentTab={currentTab} onChange={setTab} />;

  return (
    <div className="flex h-full flex-col">
      <div
        key={currentTab}
        className="flex min-h-0 flex-1 flex-col animate-plf-apple-tab motion-reduce:animate-none"
      >
        {currentTab === "permisos" ? (
          <PermissionsView
            title="Roles y permisos"
            headerExtra={tabSwitcher}
            onMatrixLoaded={setMatrix}
          />
        ) : (
          <>
            <RolesHeader
              counts={counts}
              filter={filter}
              onFilter={(next) => {
                setFilter(next);
                setPage(1);
              }}
              tabSwitcher={tabSwitcher}
              isAdmin={isAdmin}
              managedByParent={rolesManagedByParent}
              onNewRole={() => setModal("nuevo")}
            />

            <div className="min-h-0 flex-1 overflow-y-auto pb-8">
              <ListPanel
                toolbar={
                  <div className="flex flex-wrap items-center gap-2">
                    <SearchInput
                      value={search}
                      onChange={setSearch}
                      placeholder="Buscar por nombre de rol…"
                      className="w-full sm:w-[260px]"
                    />
                  </div>
                }
                selection={
                  isAdmin && selectedIds.size > 0
                    ? {
                        count: selectedIds.size,
                        pageState,
                        busy: bulkBusy,
                        onTogglePage: togglePage,
                        onClear: clearSelection,
                        actions: [
                          {
                            key: "activate",
                            label: "Activar",
                            icon: <CheckCircle2 aria-hidden className="h-3.5 w-3.5 text-emerald-600" />,
                            onClick: askBulkActivate,
                          },
                          {
                            key: "deactivate",
                            label: "Desactivar",
                            icon: <Ban aria-hidden className="h-3.5 w-3.5 text-amber-600" />,
                            onClick: askBulkDeactivate,
                          },
                          {
                            key: "delete",
                            label: "Eliminar",
                            icon: <Trash2 aria-hidden className="h-3.5 w-3.5 text-brand-red" />,
                            onClick: askBulkDelete,
                          },
                        ],
                      }
                    : undefined
                }
                footer={
                  data !== null && data.total > 0 ? (
                    <Pagination
                      loading={listLoading}
                      page={data.page}
                      pageSize={data.pageSize}
                      total={data.total}
                      totalPages={data.totalPages}
                      onPageChange={setPage}
                      onPageSizeChange={setPageSize}
                      noun="roles"
                    />
                  ) : undefined
                }
              >
                {listLoading ? (
                  error !== null ? (
                    <ErrorRetry className="p-4" onRetry={refresh}>{error}</ErrorRetry>
                  ) : (
                    <TableSkeleton rows={pageSize} columns={6} />
                  )
                ) : (
                  <RolesTable
                    rows={rows}
                    isAdmin={isAdmin}
                    unfiltered={unfiltered}
                    busyId={busyId}
                    bulkBusy={bulkBusy}
                    selectedIds={selectedIds}
                    pageState={pageState}
                    onTogglePage={togglePage}
                    onToggleSelect={toggleSelect}
                    onOpenPermissions={setPermissionDrawerRole}
                    onEdit={setModal}
                    onDelete={askDelete}
                    onNewRole={() => setModal("nuevo")}
                    onClearFilters={() => {
                      setSearch("");
                      setFilter("todos");
                    }}
                  />
                )}
              </ListPanel>
            </div>
          </>
        )}
      </div>

      {confirmation && <ConfirmDialog {...confirmation} onClose={() => setConfirmation(null)} />}

      {modal !== null && (
        <RoleModal
          role={modal === "nuevo" ? undefined : modal}
          onClose={() => setModal(null)}
          onSaved={(savedRole) => {
            const isEdit = modal !== "nuevo";
            receipts.done({
              action: isEdit ? "editar-rol" : "crear-rol",
              title: isEdit ? "Rol actualizado" : "Rol creado exitosamente",
              detail: savedRole.name,
            });
            refresh();
            // Si acabamos de crear un rol nuevo, abrir directamente el drawer de permisos para asignarle
            if (modal === "nuevo") {
              setPermissionDrawerRole(savedRole);
            }
          }}
        />
      )}

      {/* Drawer lateral editorial para ver y editar permisos del rol */}
      {permissionDrawerRole !== null && (
        <RolePermissionsDrawer
          role={permissionDrawerRole}
          matrix={matrix}
          matrixError={matrixError}
          onRetryMatrix={loadMatrix}
          onClose={() => setPermissionDrawerRole(null)}
          onSaved={(updated) => {
            receipts.done({ action: "permisos-rol", title: "Permisos del rol actualizados", detail: updated.name });
            refresh();
            setPermissionDrawerRole(null);
          }}
          onEditRole={(role) => {
            setPermissionDrawerRole(null);
            setModal(role);
          }}
        />
      )}
    </div>
  );
}
