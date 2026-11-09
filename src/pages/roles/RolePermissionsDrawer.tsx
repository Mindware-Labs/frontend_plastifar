import { AlertCircle, Search } from "lucide-react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Drawer } from "../../components/ui/Drawer";
import { ErrorRetry } from "../../components/ui/ErrorRetry";
import { Spinner } from "../../components/ui/Spinner";
import type { RoleResponse } from "../../types/api";
import type { PermissionMatrixResponse } from "../../types/permissions";
import { PermissionGroupCard } from "./drawer/PermissionGroupCard";
import { PermissionModuleTabs } from "./drawer/PermissionModuleTabs";
import { PermissionSearchBar } from "./drawer/PermissionSearchBar";
import { RolePermissionsFooter } from "./drawer/RolePermissionsFooter";
import { RoleSummaryCard } from "./drawer/RoleSummaryCard";
import { useRolePermissionsEditor } from "./drawer/useRolePermissionsEditor";

interface RolePermissionsDrawerProps {
  role: RoleResponse;
  matrix: PermissionMatrixResponse | null;
  /** Fallo al cargar el catálogo; sin él, `matrix === null` significa cargando. */
  matrixError?: string | null;
  onRetryMatrix?: () => void;
  onClose: () => void;
  onSaved: (updatedRole: RoleResponse) => void;
  onEditRole?: (role: RoleResponse) => void;
}

export function RolePermissionsDrawer({
  role,
  matrix,
  matrixError = null,
  onRetryMatrix,
  onClose,
  onSaved,
  onEditRole,
}: RolePermissionsDrawerProps) {
  const editor = useRolePermissionsEditor({ role, matrix, onClose, onSaved });
  const { isSystem, dirtyChanges, filteredGroups } = editor;

  return (
    <>
      <Drawer
        title={role.name}
        onClose={editor.handleCloseRequest}
        size="xl"
        footer={
          <RolePermissionsFooter
            isSystem={isSystem}
            hasChanges={editor.hasChanges}
            changeCount={dirtyChanges.total}
            isSaving={editor.isSaving}
            onCloseRequest={editor.handleCloseRequest}
            onSave={editor.handleSave}
          />
        }
      >
        <div className="flex flex-col gap-5 text-left">
          {/* Banner de error si falló el guardado */}
          {editor.saveError && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-[12.5px] text-red-900">
              <AlertCircle className="h-4 w-4 shrink-0 text-brand-red mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold">No se pudo guardar</p>
                <p className="text-red-700 mt-0.5">{editor.saveError}</p>
              </div>
            </div>
          )}

          <RoleSummaryCard
            role={role}
            isSystem={isSystem}
            grantedCount={editor.grantedCount}
            totalCatalogCount={editor.totalCatalogCount}
            coveragePercent={editor.coveragePercent}
            onEditRole={onEditRole}
          />

          {/* Búsqueda + acciones masivas + módulos */}
          <div className="flex flex-col gap-3">
            <PermissionSearchBar
              search={editor.search}
              onSearchChange={editor.setSearch}
              isSystem={isSystem}
              grantedCount={editor.grantedCount}
              totalCatalogCount={editor.totalCatalogCount}
              onGrantAll={editor.grantAll}
              onRevokeAll={editor.revokeAll}
            />

            {matrix && (
              <PermissionModuleTabs
                groups={matrix.groups}
                moduleTabs={editor.moduleTabs}
                selectedModule={editor.selectedModule}
                onSelect={editor.setSelectedModule}
                grants={editor.grants}
                grantedCount={editor.grantedCount}
                totalCatalogCount={editor.totalCatalogCount}
                isSystem={isSystem}
              />
            )}
          </div>

          {/* Contenido: Módulos y Permisos agrupados */}
          {matrix === null && matrixError !== null ? (
            <ErrorRetry onRetry={() => onRetryMatrix?.()}>{matrixError}</ErrorRetry>
          ) : matrix === null ? (
            <div className="flex flex-col items-center justify-center py-16 text-faint">
              <Spinner />
              <p className="mt-3 text-[12.5px]">Cargando catálogo de permisos…</p>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-200 py-14 text-center">
              <Search className="h-6 w-6 text-zinc-300" />
              <p className="mt-2 text-[13px] font-medium text-zinc-700">
                No se encontraron permisos
              </p>
              <p className="text-[12px] text-faint mt-0.5">
                Prueba con otro término de búsqueda o cambia el filtro de módulo.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filteredGroups.map((group) => (
                <PermissionGroupCard
                  key={group.module}
                  group={group}
                  grants={editor.grants}
                  isSystem={isSystem}
                  permissionMap={editor.permissionMap}
                  onToggle={editor.togglePermission}
                  onGrantModule={editor.grantModule}
                  onRevokeModule={editor.revokeModule}
                />
              ))}
            </div>
          )}
        </div>
      </Drawer>

      {/* Diálogo de confirmación para descartar cambios */}
      {editor.confirmDiscard && (
        <ConfirmDialog
          tone="warn"
          title="Descartar cambios"
          description={
            <>
              Tienes <strong className="font-semibold text-ink">{dirtyChanges.total}</strong>{" "}
              {dirtyChanges.total === 1 ? "cambio sin guardar" : "cambios sin guardar"} en los permisos de{" "}
              <strong className="font-semibold text-ink">{role.name}</strong>. ¿Deseas descartarlos y salir?
            </>
          }
          confirmLabel="Descartar y salir"
          cancelLabel="Continuar editando"
          onClose={() => editor.setConfirmDiscard(false)}
          onConfirm={() => {
            editor.setConfirmDiscard(false);
            onClose();
          }}
        />
      )}
    </>
  );
}
