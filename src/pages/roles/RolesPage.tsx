import { Ban, CheckCircle2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PhoneCardList } from "../../components/phone-list/PhoneCardList";
import { PhoneFilterSheet, SheetSortFields } from "../../components/phone-list/PhoneFilterSheet";
import { PhoneListControls } from "../../components/phone-list/PhoneListControls";
import { PhoneListShell } from "../../components/phone-list/PhoneListShell";
import { Button } from "../../components/ui/Button";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ListPanel } from "../../components/ui/ListPanel";
import { Pagination } from "../../components/ui/Pagination";
import { SearchInput } from "../../components/ui/SearchInput";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useAuth } from "../../context/useAuth";
import { useIsMobile } from "../../hooks/useIsMobile";
import { usePermissions } from "../../hooks/usePermissions";
import { useTablePageSelection } from "../../hooks/useTablePageSelection";
import type { RoleResponse } from "../../types/api";
import { PermissionsView } from "../permissions/PermissionsPage";
import { RoleModal } from "./RoleModal";
import { RolePermissionsDrawer } from "./RolePermissionsDrawer";
import { RoleCard } from "./list/RoleCard";
import { RolesHeader, RolesSummary } from "./list/RolesHeader";
import { RolesTable } from "./list/RolesTable";
import { RolesTabSwitcher, type RolesTab } from "./list/RolesTabSwitcher";
import type { FilterKey } from "./list/roleListModel";
import { useRoleActions } from "./list/useRoleActions";
import { useRoleDirectory } from "./list/useRoleDirectory";
import { useRolePermissionsCatalog } from "./list/useRolePermissionsCatalog";

export function RolesPage() {
  const { user } = useAuth();
  // Fuera de la región madre, o viendo otra, los roles se consultan; crearlos y editarlos es de RD (D10).
  const { rolesManagedByParent } = usePermissions();
  const isAdmin = Boolean(user?.isAdmin) && !rolesManagedByParent;
  const phone = useIsMobile(639);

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
  const filterRoles = (next: FilterKey) => {
    setFilter(next);
    setPage(1);
  };
  const clearCriteria = () => {
    setSearch("");
    setFilter("todos");
  };
  const bulkActions = [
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
  ];

  // On phones the tags leave the header and drop, finger-sized, above the cards.
  const summary = <RolesSummary counts={counts} filter={filter} onFilter={filterRoles} touch={phone} />;
  const header = (
    <RolesHeader
      summary={phone ? undefined : summary}
      tabSwitcher={phone ? undefined : tabSwitcher}
      isAdmin={isAdmin}
      managedByParent={rolesManagedByParent}
      phone={phone}
      onNewRole={() => setModal("nuevo")}
    />
  );
  // On phones the view switcher leaves the header and spans its own row, first in both views.
  const phoneTabRail = (
    <div className="mb-3 shrink-0">
      <RolesTabSwitcher currentTab={currentTab} onChange={setTab} fullWidth />
    </div>
  );

  const rolesView = phone ? (
    <PhoneListShell
      controls={
        <PhoneListControls
          search={search}
          onSearch={setSearch}
          placeholder="Buscar roles…"
          renderFilters={(close) => (
            // Status and kind live in the tags: the sheet only holds the page size.
            <PhoneFilterSheet
              eyebrow="Roles"
              doneLabel={data === null ? "Listo" : `Ver ${data.total} ${data.total === 1 ? "rol" : "roles"}`}
              canClear={false}
              onClear={() => {}}
              onClose={close}
            >
              <SheetSortFields pageSize={pageSize} onPageSizeChange={setPageSize} noun="roles" />
            </PhoneFilterSheet>
          )}
          selection={{
            count: isAdmin ? selectedIds.size : 0,
            pageState,
            busy: bulkBusy,
            onTogglePage: togglePage,
            onClear: clearSelection,
            actions: bulkActions,
          }}
          trailing={
            isAdmin ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setModal("nuevo")}
                aria-label="Nuevo rol"
                title="Nuevo rol"
                className="!h-10 w-10 shrink-0 !px-0"
              >
                <Plus className="size-5" strokeWidth={2.5} />
              </Button>
            ) : null
          }
        />
      }
      header={
        <>
          {phoneTabRail}
          {header}
        </>
      }
      summary={summary}
      notices={
        // With stale cards on screen the load receipt reports the failure instead.
        listLoading && error !== null ? (
          <ErrorRetry className="mb-3" onRetry={refresh}>
            {error}
          </ErrorRetry>
        ) : null
      }
    >
      <PhoneCardList
        rows={rows}
        data={data}
        loading={listLoading}
        hasError={error !== null}
        pageSize={pageSize}
        skeletonLabel="Cargando los roles"
        hasCriteria={!unfiltered}
        onClearCriteria={clearCriteria}
        empty={{
          icon: ShieldCheck,
          filteredTitle: "Ningún rol coincide con este filtro o búsqueda.",
          emptyTitle: "Todavía no hay roles creados.",
          emptyDescription: isAdmin
            ? "Crea el primero con el botón «+» de arriba."
            : "Cuando se creen roles, aparecerán aquí.",
        }}
        noun="roles"
        nounSingular="rol"
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        renderCard={(role) => (
          <RoleCard
            key={role.id}
            role={role}
            isAdmin={isAdmin}
            checked={selectedIds.has(role.id)}
            busy={busyId === role.id || bulkBusy}
            onToggleSelect={toggleSelect}
            onOpenPermissions={setPermissionDrawerRole}
            onEdit={setModal}
            onDelete={askDelete}
          />
        )}
      />
    </PhoneListShell>
  ) : (
    <>
      {header}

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
                  actions: bulkActions,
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
              onClearFilters={clearCriteria}
            />
          )}
        </ListPanel>
      </div>
    </>
  );

  return (
    <div className="flex h-full flex-col">
      <div
        key={currentTab}
        className="flex min-h-0 flex-1 flex-col animate-plf-apple-tab motion-reduce:animate-none"
      >
        {currentTab === "permisos" ? (
          <>
            {/* The matrix keeps its own two-axis scroll on phones; only the page chrome adapts here. */}
            <PermissionsView
              title={phone ? "Permisos" : "Roles y permisos"}
              headerExtra={phone ? undefined : tabSwitcher}
              belowHeader={phone ? phoneTabRail : undefined}
              onMatrixLoaded={setMatrix}
            />
          </>
        ) : (
          rolesView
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
