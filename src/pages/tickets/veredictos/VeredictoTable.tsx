import { Ban, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import { RowAction } from "../../../components/ui/RowAction";
import { SelectBox } from "../../../components/ui/SelectBox";
import { StatusDot } from "../../../components/ui/StatusDot";
import { formatDateTime } from "../../../lib/format";
import type { TicketVerdictResponse } from "../../../types/api";

interface VeredictoTableProps {
  rows: TicketVerdictResponse[];
  /** Solo un administrador ve la selección y las acciones. */
  isAdmin: boolean;
  pageState: boolean | "mixed";
  onTogglePage: () => void;
  selectedIds: ReadonlySet<number>;
  onToggleSelect: (id: number) => void;
  busyId: number | null;
  bulkBusy: boolean;
  onEdit: (verdict: TicketVerdictResponse) => void;
  onToggleActive: (verdict: TicketVerdictResponse) => void;
  onDelete: (verdict: TicketVerdictResponse) => void;
}

/** Tabla del catálogo de veredictos. */
export function VeredictoTable({
  rows,
  isAdmin,
  pageState,
  onTogglePage,
  selectedIds,
  onToggleSelect,
  busyId,
  bulkBusy,
  onEdit,
  onToggleActive,
  onDelete,
}: VeredictoTableProps) {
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
            <Th>Veredicto</Th>
            <Th>Tickets</Th>
            <Th>Estado</Th>
            <Th>Actualizado</Th>
            {isAdmin && <Th className="w-28 text-right">Acciones</Th>}
          </HeadRow>
        </thead>
        <tbody>
          {rows.map((verdict) => {
            const checked = selectedIds.has(verdict.id);
            return (
              <Row key={verdict.id} busy={busyId === verdict.id || bulkBusy} data-checked={checked}>
                {isAdmin && (
                  <Td className="w-10 text-center">
                    <div className="flex items-center justify-center">
                      <SelectBox checked={checked} onToggle={() => onToggleSelect(verdict.id)} label={`Seleccionar ${verdict.name}`} />
                    </div>
                  </Td>
                )}
                <Td className="text-[13px] font-medium text-ink">{verdict.name}</Td>
                <Td className="text-[12.5px] text-subtle">{verdict.ticketCount}</Td>
                <Td>
                  <StatusDot active={verdict.isActive} />
                </Td>
                <Td className="whitespace-nowrap text-[12.5px] text-subtle">{formatDateTime(verdict.updatedAt)}</Td>

                {isAdmin && (
                  <Td>
                    <div className="flex items-center justify-end gap-1">
                      <RowAction
                        label={`Editar ${verdict.name}`}
                        icon={Pencil}
                        onClick={() => onEdit(verdict)}
                        disabled={busyId === verdict.id}
                      />
                      <RowAction
                        label={verdict.isActive ? `Desactivar ${verdict.name}` : `Activar ${verdict.name}`}
                        icon={verdict.isActive ? Ban : CheckCircle2}
                        onClick={() => onToggleActive(verdict)}
                        disabled={busyId === verdict.id}
                      />
                      <RowAction
                        label={`Eliminar ${verdict.name}`}
                        icon={Trash2}
                        onClick={() => onDelete(verdict)}
                        disabled={busyId === verdict.id}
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
