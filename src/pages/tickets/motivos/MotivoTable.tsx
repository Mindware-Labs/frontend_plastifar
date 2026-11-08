import { Ban, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import { RowAction } from "../../../components/ui/RowAction";
import { SelectBox } from "../../../components/ui/SelectBox";
import { formatDateTime } from "../../../lib/format";
import type { TicketTopicResponse } from "../../../types/api";
import { priorityBadgeClass } from "./motivoListModel";

interface MotivoTableProps {
  rows: TicketTopicResponse[];
  /** Solo un administrador ve la selección y las acciones. */
  isAdmin: boolean;
  /** El camino, no el nombre: dos departamentos pueden llamarse igual. */
  departmentPathById: Map<number, string>;
  pageState: boolean | "mixed";
  onTogglePage: () => void;
  selectedIds: ReadonlySet<number>;
  onToggleSelect: (id: number) => void;
  busyId: number | null;
  bulkBusy: boolean;
  onEdit: (topic: TicketTopicResponse) => void;
  onToggleActive: (topic: TicketTopicResponse) => void;
  onDelete: (topic: TicketTopicResponse) => void;
}

/** Tabla del catálogo de motivos. */
export function MotivoTable({
  rows,
  isAdmin,
  departmentPathById,
  pageState,
  onTogglePage,
  selectedIds,
  onToggleSelect,
  busyId,
  bulkBusy,
  onEdit,
  onToggleActive,
  onDelete,
}: MotivoTableProps) {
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
                    label={pageState === true ? "Quitar la selección de esta página" : "Seleccionar toda la página"}
                  />
                </div>
              </Th>
            )}
            <Th>Motivo</Th>
            <Th>Departamento</Th>
            <Th>Prioridad</Th>
            <Th>Formulario sugerido</Th>
            <Th>Tickets</Th>
            <Th>Estado</Th>
            <Th>Actualizado</Th>
            {isAdmin && <Th className="w-28 text-right">Acciones</Th>}
          </HeadRow>
        </thead>
        <tbody>
          {rows.map((topic) => {
            const checked = selectedIds.has(topic.id);
            return (
              <Row key={topic.id} busy={busyId === topic.id || bulkBusy} data-checked={checked}>
                {isAdmin && (
                  <Td className="w-10 text-center">
                    <div className="flex items-center justify-center">
                      <SelectBox checked={checked} onToggle={() => onToggleSelect(topic.id)} label={`Seleccionar ${topic.name}`} />
                    </div>
                  </Td>
                )}
                <Td className="text-[13px] font-medium text-ink">{topic.name}</Td>
                <Td className="text-[12.5px] text-ink">
                  {topic.defaultDepartmentId == null ? (
                    <span className="text-zinc-400 font-normal">—</span>
                  ) : (
                    (departmentPathById.get(topic.defaultDepartmentId) ?? topic.defaultDepartmentName ?? "—")
                  )}
                </Td>
                <Td>
                  <span
                    className={`inline-flex items-center rounded-edge border px-1.5 py-0.5 text-[11px] font-medium ${priorityBadgeClass(
                      topic.defaultPriority,
                    )}`}
                  >
                    {topic.defaultPriority}
                  </span>
                </Td>
                <Td className="text-[12px]">
                  {topic.suggestedFormLabel ? (
                    <span className="inline-flex items-center gap-1 rounded bg-zinc-100 border border-zinc-200/80 px-2 py-0.5 font-medium text-zinc-800">
                      {topic.suggestedFormLabel}
                    </span>
                  ) : (
                    <span className="text-zinc-400 font-normal">—</span>
                  )}
                </Td>
                <Td className="text-[12.5px] text-subtle">{topic.ticketCount}</Td>
                <Td>
                  <span className="inline-flex items-center gap-1.5 text-[12.5px]">
                    <span
                      aria-hidden
                      className={`h-[7px] w-[7px] rounded-full ${topic.isActive ? "bg-brand-green" : "bg-line-strong"}`}
                    />
                    <span className={topic.isActive ? "text-ink" : "text-subtle"}>
                      {topic.isActive ? "Activo" : "Inactivo"}
                    </span>
                  </span>
                </Td>
                <Td className="whitespace-nowrap text-[12.5px] text-subtle">{formatDateTime(topic.updatedAt)}</Td>

                {isAdmin && (
                  <Td>
                    <div className="flex items-center justify-end gap-1">
                      <RowAction
                        label={`Editar ${topic.name}`}
                        icon={Pencil}
                        onClick={() => onEdit(topic)}
                        disabled={busyId === topic.id}
                      />
                      <RowAction
                        label={topic.isActive ? `Desactivar ${topic.name}` : `Activar ${topic.name}`}
                        icon={topic.isActive ? Ban : CheckCircle2}
                        onClick={() => onToggleActive(topic)}
                        disabled={busyId === topic.id}
                      />
                      <RowAction
                        label={`Eliminar ${topic.name}`}
                        icon={Trash2}
                        onClick={() => onDelete(topic)}
                        disabled={busyId === topic.id}
                        danger
                      />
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
