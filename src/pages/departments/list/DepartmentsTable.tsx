import { Building, Lock, Pencil, Power, Shield, Trash2, UserCheck, Users } from "lucide-react";
import { Badge } from "../../../components/ui/Badge";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import { RowAction } from "../../../components/ui/RowAction";
import { SelectBox } from "../../../components/ui/SelectBox";
import { StatusDot } from "../../../components/ui/StatusDot";
import type { DepartmentResponse } from "../../../types/api";

interface DepartmentsTableProps {
  rows: DepartmentResponse[];
  canWrite: boolean;
  pageState: boolean | "mixed";
  selectedIds: ReadonlySet<number>;
  busyId: number | null;
  onTogglePage: () => void;
  onToggleSelect: (id: number) => void;
  onEdit: (department: DepartmentResponse) => void;
  onToggle: (department: DepartmentResponse) => void;
  onDelete: (department: DepartmentResponse) => void;
}

/** Tabla de departamentos con casillas de selección y acciones por fila. */
export function DepartmentsTable({
  rows,
  canWrite,
  pageState,
  selectedIds,
  busyId,
  onTogglePage,
  onToggleSelect,
  onEdit,
  onToggle,
  onDelete,
}: DepartmentsTableProps) {
  return (
    <div className="plf-results-in">
      <DataTable>
        <thead>
          <HeadRow>
            {canWrite && (
              <Th className="w-10 text-center">
                <div className="flex items-center justify-center">
                  <SelectBox
                    checked={pageState}
                    onToggle={onTogglePage}
                    label={pageState === true ? "Quitar la selección de esta página" : "Seleccionar toda la página"}
                  />
                </div>
              </Th>
            )}
            <Th className="w-48">Sede</Th>
            <Th className="w-1/4">Departamento</Th>
            <Th className="w-36 text-center">Tipo</Th>
            <Th className="w-1/4">Administrador</Th>
            <Th className="w-44">Permisos</Th>
            <Th className="w-24">Estado</Th>
            {canWrite && <Th className="w-24 text-right">Acciones</Th>}
          </HeadRow>
        </thead>
        <tbody>
          {rows.map((d) => {
            const checked = selectedIds.has(d.id);
            const propios = d.staffCount ?? 0;

            return (
              <Row key={d.id} busy={busyId === d.id} data-checked={checked}>
                {canWrite && (
                  <Td className="w-10 text-center">
                    <div className="flex items-center justify-center">
                      <SelectBox
                        checked={checked}
                        onToggle={() => onToggleSelect(d.id)}
                        label={`Seleccionar ${d.name}`}
                      />
                    </div>
                  </Td>
                )}

                <Td>
                  {d.sedeName ? (
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-zinc-800">
                      <Building className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span className="truncate">{d.sedeName}</span>
                    </span>
                  ) : (
                    <span className="text-[12px] text-faint">Sin sede</span>
                  )}
                </Td>

                <Td>
                  <span className="text-[12.5px] font-semibold text-ink">
                    {d.name}
                  </span>
                </Td>

                <Td className="text-center">
                  {d.type === "Privado" ? (
                    <Badge tone="slate" className="gap-1">
                      <Lock className="h-2.5 w-2.5" />
                      Privado
                    </Badge>
                  ) : (
                    <Badge tone="neutral" className="gap-1">
                      <Users className="h-2.5 w-2.5" />
                      Público
                    </Badge>
                  )}
                </Td>

                <Td>
                  {d.managerName ? (
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-zinc-800">
                      <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span className="truncate">{d.managerName}</span>
                    </span>
                  ) : (
                    <span className="text-[12px] text-faint">Sin administrador</span>
                  )}
                </Td>

                <Td>
                  {d.defaultRoleName ? (
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12px] text-zinc-700">
                      <Shield className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                      <span>{d.defaultRoleName}</span>
                    </span>
                  ) : (
                    <span className="text-[12px] text-faint">Sin rol</span>
                  )}
                </Td>

                <Td>
                  <StatusDot active={d.isActive} />
                </Td>

                {canWrite && (
                  <Td>
                    <div className="flex items-center justify-end gap-1">
                      <RowAction
                        label={`Editar ${d.name}`}
                        icon={Pencil}
                        onClick={() => onEdit(d)}
                        disabled={busyId === d.id}
                      />
                      <RowAction
                        label={d.isActive ? `Desactivar ${d.name}` : `Reactivar ${d.name}`}
                        icon={Power}
                        onClick={() => onToggle(d)}
                        disabled={busyId === d.id}
                      />
                      {propios === 0 && (
                        <RowAction
                          label={`Eliminar ${d.name}`}
                          icon={Trash2}
                          danger
                          onClick={() => onDelete(d)}
                          disabled={busyId === d.id}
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
