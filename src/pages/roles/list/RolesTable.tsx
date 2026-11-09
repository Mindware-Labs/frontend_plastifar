import { KeyRound, Lock, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import { EmptyResult } from "../../../components/ui/EmptyResult";
import { ListEmptyState } from "../../../components/ui/ListEmptyState";
import { RowAction } from "../../../components/ui/RowAction";
import { SelectBox } from "../../../components/ui/SelectBox";
import { StatusDot } from "../../../components/ui/StatusDot";
import type { RoleResponse } from "../../../types/api";
import { permissionCountLabel } from "./roleListModel";

interface RolesTableProps {
  rows: RoleResponse[];
  isAdmin: boolean;
  unfiltered: boolean;
  busyId: number | null;
  bulkBusy: boolean;
  selectedIds: Set<number>;
  pageState: boolean | "mixed";
  onTogglePage: () => void;
  onToggleSelect: (id: number) => void;
  onOpenPermissions: (role: RoleResponse) => void;
  onEdit: (role: RoleResponse) => void;
  onDelete: (role: RoleResponse) => void;
  onNewRole: () => void;
  onClearFilters: () => void;
}

/** Los roles del sistema no se tocan: sostienen los permisos base. */
function canManage(isAdmin: boolean, role: RoleResponse) {
  return isAdmin && !role.isSystem;
}

export function RolesTable({
  rows,
  isAdmin,
  unfiltered,
  busyId,
  bulkBusy,
  selectedIds,
  pageState,
  onTogglePage,
  onToggleSelect,
  onOpenPermissions,
  onEdit,
  onDelete,
  onNewRole,
  onClearFilters,
}: RolesTableProps) {
  return (
    <div className="plf-results-in">
      <DataTable>
        <thead>
          <HeadRow>
            {isAdmin && (
              <Th className="w-10 text-center">
                <div className="flex items-center justify-center">
                  <SelectBox
                    checked={pageState}
                    onToggle={onTogglePage}
                    label={
                      pageState === true
                        ? "Quitar la selección de esta página"
                        : "Seleccionar roles personalizados de esta página"
                    }
                  />
                </div>
              </Th>
            )}
            <Th>Nombre</Th>
            <Th>Tipo</Th>
            <Th>Permisos</Th>
            <Th>Estado</Th>
            {isAdmin && <Th className="w-28 text-right">Acciones</Th>}
          </HeadRow>
        </thead>
        <tbody>
          {rows.map((role) => {
            const checked = selectedIds.has(role.id);
            return (
              <Row
                key={role.id}
                busy={busyId === role.id || bulkBusy}
                data-checked={checked}
                onClick={() => onOpenPermissions(role)}
                className="cursor-pointer hover:bg-zinc-50/80 transition-colors group"
              >
                {isAdmin && (
                  <Td className="w-10 text-center" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-center">
                      {role.isSystem ? (
                        <span
                          className="inline-block size-4.5 rounded-[5px] border border-dashed border-zinc-200 bg-zinc-50"
                          title="Los roles del sistema no se incluyen en acciones en lote"
                        />
                      ) : (
                        <SelectBox
                          checked={checked}
                          onToggle={() => onToggleSelect(role.id)}
                          label={`Seleccionar ${role.name}`}
                        />
                      )}
                    </div>
                  </Td>
                )}
                <Td className="text-[13px] font-semibold text-ink group-hover:text-brand-red transition-colors">
                  {role.name}
                </Td>
                <Td>
                  {role.isSystem ? (
                    <Badge tone="neutral">Sistema</Badge>
                  ) : (
                    <Badge tone="green">Personalizado</Badge>
                  )}
                </Td>
                <Td>
                  {role.isSystem ? (
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenPermissions(role);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/90 bg-zinc-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-600 select-none cursor-pointer hover:bg-zinc-200/70 hover:border-zinc-300 transition-colors"
                      title="Ver permisos protegidos del sistema"
                    >
                      <Lock className="h-3 w-3 text-zinc-400" />
                      <span>Catálogo completo</span>
                    </span>
                  ) : (
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenPermissions(role);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-900 transition-colors select-none cursor-pointer shadow-2xs"
                      title="Ver y configurar permisos del rol"
                    >
                      <KeyRound className="h-3 w-3 text-brand-red" />
                      <span>{permissionCountLabel(role.permissions.length)}</span>
                    </span>
                  )}
                </Td>
                <Td>
                  <StatusDot active={role.isActive} />
                </Td>
                {isAdmin && (
                  <Td onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <RowAction
                        label={`Ver permisos de ${role.name}`}
                        icon={KeyRound}
                        onClick={() => onOpenPermissions(role)}
                      />
                      {canManage(isAdmin, role) && (
                        <>
                          <RowAction
                            label={`Editar datos de ${role.name}`}
                            icon={Pencil}
                            onClick={() => onEdit(role)}
                            disabled={busyId === role.id}
                          />
                          <RowAction
                            label={`Eliminar ${role.name}`}
                            icon={Trash2}
                            onClick={() => onDelete(role)}
                            disabled={busyId === role.id}
                            danger
                          />
                        </>
                      )}
                    </div>
                  </Td>
                )}
              </Row>
            );
          })}
        </tbody>
      </DataTable>

      {rows.length === 0 &&
        (unfiltered ? (
          <ListEmptyState
            icon={ShieldCheck}
            isFiltered={false}
            filteredTitle=""
            emptyTitle="Todavía no hay roles creados."
            action={
              isAdmin && (
                <Button size="sm" onClick={onNewRole}>
                  <Plus className="h-[15px] w-[15px]" />
                  Nuevo rol
                </Button>
              )
            }
          />
        ) : (
          <EmptyResult
            message="Ningún rol coincide con este filtro o búsqueda."
            onClear={onClearFilters}
          />
        ))}
    </div>
  );
}
