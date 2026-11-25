import { Building, Pencil, Power, Trash2 } from "lucide-react";
import { Badge } from "../../../components/ui/Badge";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import { RowAction } from "../../../components/ui/RowAction";
import { SelectBox } from "../../../components/ui/SelectBox";
import { StatusDot } from "../../../components/ui/StatusDot";
import type { Sede } from "../../../types/sedes";

interface SedesTableProps {
  rows: Sede[];
  canWrite: boolean;
  pageState: boolean | "mixed";
  selectedIds: ReadonlySet<number>;
  busyId: number | null;
  bulkBusy: boolean;
  onTogglePage: () => void;
  onToggleSelect: (id: number) => void;
  onEdit: (sede: Sede) => void;
  onToggle: (sede: Sede) => void;
  onDelete: (sede: Sede) => void;
}

/** Tabla de sedes con casillas de selección y acciones por fila. */
export function SedesTable({
  rows,
  canWrite,
  pageState,
  selectedIds,
  busyId,
  bulkBusy,
  onTogglePage,
  onToggleSelect,
  onEdit,
  onToggle,
  onDelete,
}: SedesTableProps) {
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
            <Th>Nombre de la sede</Th>
            <Th>Dirección / Ubicación</Th>
            <Th className="w-36 text-center">Departamentos</Th>
            <Th className="w-24">Estado</Th>
            {canWrite && <Th className="w-24 text-right">Acciones</Th>}
          </HeadRow>
        </thead>
        <tbody>
          {rows.map((sede) => {
            const checked = selectedIds.has(sede.id);
            return (
              <Row key={sede.id} busy={busyId === sede.id || bulkBusy} data-checked={checked}>
                {canWrite && (
                  <Td className="w-10 text-center">
                    <div className="flex items-center justify-center">
                      <SelectBox
                        checked={checked}
                        onToggle={() => onToggleSelect(sede.id)}
                        label={`Seleccionar ${sede.name}`}
                      />
                    </div>
                  </Td>
                )}
                {/* 1. NOMBRE */}
                <Td>
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-zinc-50 text-subtle">
                      <Building className="h-3.5 w-3.5" />
                    </div>
                    <span className="font-medium text-[13px] text-ink">{sede.name}</span>
                  </div>
                </Td>

                {/* 2. DIRECCIÓN */}
                <Td>
                  {sede.address ? (
                    <span className="text-[12.5px] text-zinc-700">{sede.address}</span>
                  ) : (
                    <span className="text-[12px] text-faint">Sin dirección registrada</span>
                  )}
                </Td>

                {/* 3. DEPARTAMENTOS ASOCIADOS */}
                <Td className="text-center">
                  <Badge tone={sede.departmentCount > 0 ? "slate" : "neutral"}>
                    {sede.departmentCount}{" "}
                    {sede.departmentCount === 1 ? "departamento" : "departamentos"}
                  </Badge>
                </Td>

                {/* 4. ESTADO */}
                <Td>
                  <StatusDot active={sede.isActive} />
                </Td>

                {/* 5. ACCIONES */}
                {canWrite && (
                  <Td>
                    <div className="flex items-center justify-end gap-1">
                      <RowAction
                        label={`Editar ${sede.name}`}
                        icon={Pencil}
                        onClick={() => onEdit(sede)}
                        disabled={busyId === sede.id}
                      />
                      <RowAction
                        label={sede.isActive ? `Desactivar ${sede.name}` : `Reactivar ${sede.name}`}
                        icon={Power}
                        onClick={() => onToggle(sede)}
                        disabled={busyId === sede.id}
                      />
                      {sede.departmentCount === 0 && (
                        <RowAction
                          label={`Eliminar ${sede.name}`}
                          icon={Trash2}
                          danger
                          onClick={() => onDelete(sede)}
                          disabled={busyId === sede.id}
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
