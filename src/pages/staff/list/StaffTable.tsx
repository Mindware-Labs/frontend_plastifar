import { LogOut, Pencil, Trash2, UserCheck, UserX } from "lucide-react";
import { Link } from "react-router-dom";
import { Avatar } from "../../../components/ui/Avatar";
import { Badge } from "../../../components/ui/Badge";
import { DataTable, HeadRow, Row, Td, Th, type SortDir } from "../../../components/ui/DataTable";
import { RowAction } from "../../../components/ui/RowAction";
import { SelectBox } from "../../../components/ui/SelectBox";
import { StatusDot } from "../../../components/ui/StatusDot";
import type { StaffResponse } from "../../../types/api";
import { STAFF_COLUMNS, staffFullName, type StaffSortKey } from "./staffListModel";

interface StaffTableProps {
  rows: StaffResponse[];
  /** Sin permisos de administrador no se dibujan casillas ni acciones. */
  isAdmin: boolean;
  canManage: (member: StaffResponse) => boolean;
  sortOf: (key: StaffSortKey) => { dir: SortDir | null; onToggle: () => void };
  pageState: boolean | "mixed";
  onTogglePage: () => void;
  selectedIds: readonly number[];
  onToggleSelect: (id: number) => void;
  busyId: number | null;
  departmentName: (id: number) => string;
  onOpen: (id: number) => void;
  onEdit: (member: StaffResponse) => void;
  onRevokeSessions: (member: StaffResponse) => void;
  onDeactivate: (member: StaffResponse) => void;
  onActivate: (member: StaffResponse) => void;
  onDelete: (member: StaffResponse) => void;
}

/** Tabla del personal; la fila entera lleva a la ficha y los controles internos no propagan el clic. */
export function StaffTable({
  rows,
  isAdmin,
  canManage,
  sortOf,
  pageState,
  onTogglePage,
  selectedIds,
  onToggleSelect,
  busyId,
  departmentName,
  onOpen,
  onEdit,
  onRevokeSessions,
  onDeactivate,
  onActivate,
  onDelete,
}: StaffTableProps) {
  return (
    <div className="plf-results-in">
      <DataTable>
        <thead>
          <HeadRow>
            {isAdmin && (
              <Th className="w-10 px-2 text-center">
                <div className="flex items-center justify-center">
                  <SelectBox
                    checked={pageState}
                    label={
                      pageState === true
                        ? "Quitar la selección de esta página"
                        : "Seleccionar todos los colaboradores de esta página"
                    }
                    onToggle={onTogglePage}
                  />
                </div>
              </Th>
            )}
            <Th className="w-20">ID</Th>
            {STAFF_COLUMNS.map(({ key, label }) => (
              <Th key={key} sort={sortOf(key)}>
                {label}
              </Th>
            ))}
            {isAdmin && <Th className="w-36 text-right">Acciones</Th>}
          </HeadRow>
        </thead>

        <tbody>
          {rows.map((member) => {
            const checked = selectedIds.includes(member.id);
            const busy = busyId === member.id;
            const manageable = canManage(member);
            const name = staffFullName(member);
            return (
              <Row
                key={member.id}
                busy={busy}
                data-checked={checked}
                onClick={() => onOpen(member.id)}
                className="cursor-pointer"
              >
                {isAdmin && (
                  <Td className="w-10 px-2 text-center" onClick={(event) => event.stopPropagation()}>
                    {/* La propia fila va sin casilla: una deshabilitada invitaría a preguntar por qué. */}
                    {manageable && (
                      <div className="flex items-center justify-center">
                        <SelectBox checked={checked} label={`Seleccionar a ${name}`} onToggle={() => onToggleSelect(member.id)} />
                      </div>
                    )}
                  </Td>
                )}
                <Td className="text-[12.5px] tabular-nums text-faint">#{member.id}</Td>
                <Td>
                  <Link
                    to={`/staff/${member.id}`}
                    className="flex items-center gap-2.5 rounded-edge underline-offset-4 outline-none
                      focus-visible:ring-3 focus-visible:ring-brand-red/20"
                  >
                    <Avatar name={name} seed={member.id} />
                    <span className="whitespace-nowrap text-[13px] font-medium text-ink hover:underline">{name}</span>
                  </Link>
                </Td>
                <Td className="text-[12.5px] text-brand-gray">{departmentName(member.primaryDepartmentId)}</Td>
                <Td className="text-[12.5px] text-brand-gray">{member.email}</Td>
                <Td>
                  <div className="flex flex-wrap items-center gap-1">
                    {member.primaryRoleName ? <Badge>{member.primaryRoleName}</Badge> : <Badge tone="slate">Sin rol</Badge>}
                    {member.isAdmin ? <Badge tone="red">Administrador</Badge> : null}
                  </div>
                </Td>
                <Td>
                  <StatusDot active={member.isActive} />
                </Td>
                {isAdmin && (
                  <Td onClick={(event) => event.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <RowAction label={`Editar a ${name}`} icon={Pencil} onClick={() => onEdit(member)} disabled={busy} />
                      {member.isActive && manageable && (
                        <>
                          <RowAction
                            label={`Cerrar las sesiones de ${name}`}
                            icon={LogOut}
                            onClick={() => onRevokeSessions(member)}
                            disabled={busy}
                          />
                          <RowAction
                            label={`Desactivar a ${name}`}
                            icon={UserX}
                            onClick={() => onDeactivate(member)}
                            disabled={busy}
                          />
                        </>
                      )}
                      {!member.isActive && manageable && (
                        <RowAction
                          label={`Reactivar a ${name}`}
                          icon={UserCheck}
                          onClick={() => onActivate(member)}
                          disabled={busy}
                        />
                      )}
                      {manageable && (
                        <RowAction
                          label={`Eliminar a ${name}`}
                          icon={Trash2}
                          onClick={() => onDelete(member)}
                          disabled={busy}
                          danger
                        />
                      )}
                    </div>
                  </Td>
                )}
              </Row>
            );
          })}
        </tbody>
      </DataTable>
    </div>
  );
}
