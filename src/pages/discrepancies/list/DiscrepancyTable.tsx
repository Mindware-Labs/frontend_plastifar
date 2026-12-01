import { Eye, FileText, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { DataTable, HeadRow, Row, Td, Th, type SortDir } from "../../../components/ui/DataTable";
import { RowAction } from "../../../components/ui/RowAction";
import { SelectBox } from "../../../components/ui/SelectBox";
import { Tooltip } from "../../../components/ui/Tooltip";
import { formatDay } from "../../../lib/dates";
import type { DiscrepancySummary } from "../../../types/discrepancies";
import { DiscrepancyStatusBadge } from "../DiscrepancyStatusBadge";
import type { DiscrepancySortKey } from "./discrepancyListModel";
import { enterpriseFormDashboardPath } from "../../../lib/enterpriseFormRoutes";

interface DiscrepancyTableProps {
  rows: DiscrepancySummary[];
  sortOf: (key: DiscrepancySortKey) => { dir: SortDir | null; onToggle: () => void };
  pageState: boolean | "mixed";
  onTogglePage: () => void;
  selectedIds: ReadonlySet<number>;
  onToggleSelect: (id: number) => void;
  onOpenSummary: (id: number) => void;
  onOpenDocument: (id: number) => void;
}

/** Tabla de investigaciones; la fila abre el resumen lateral y el número, el dashboard en su ticket. */
export function DiscrepancyTable({
  rows,
  sortOf,
  pageState,
  onTogglePage,
  selectedIds,
  onToggleSelect,
  onOpenSummary,
  onOpenDocument,
}: DiscrepancyTableProps) {
  return (
    <div className="plf-results-in">
      <DataTable>
        <thead>
          <HeadRow>
            <Th className="w-9 px-2 text-center">
              <SelectBox
                checked={pageState}
                label={pageState === true ? "Quitar selección de la página" : "Seleccionar toda la página"}
                onToggle={onTogglePage}
              />
            </Th>
            <Th sort={sortOf("numero")}>Número</Th>
            <Th sort={sortOf("ticket")}>Ticket</Th>
            <Th sort={sortOf("cliente")}>Cliente</Th>
            <Th sort={sortOf("fecha")}>Fecha</Th>
            <Th>Despachador</Th>
            <Th>Seguridad</Th>
            <Th>Estado</Th>
            <Th className="w-24 text-right">Acciones</Th>
          </HeadRow>
        </thead>
        <tbody>
          {rows.map((item) => {
            const isChecked = selectedIds.has(item.id);
            return (
              <Row
                key={item.id}
                className={`cursor-pointer ${isChecked ? "bg-brand-red/[0.03]" : ""}`}
                onClick={() => onOpenSummary(item.id)}
              >
                <Td className="w-9 px-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <SelectBox
                    checked={isChecked}
                    label={`Seleccionar investigación ${item.number}`}
                    onToggle={() => onToggleSelect(item.id)}
                  />
                </Td>
                <Td>
                  <Link
                    to={enterpriseFormDashboardPath("discrepancy", item.id, item.ticketId)}
                    onClick={(event) => event.stopPropagation()}
                    className="whitespace-nowrap font-mono text-[12px] font-medium text-ink hover:text-brand-red"
                  >
                    {item.number}
                  </Link>
                </Td>
                <Td className="whitespace-nowrap font-mono text-[12px] text-brand-gray">{item.ticketNumber}</Td>
                <Td className="text-[12.5px] text-brand-gray">
                  <span title={item.clientName ?? undefined} className="block max-w-[200px] truncate">
                    {item.clientName ?? "—"}
                  </span>
                </Td>
                <Td className="whitespace-nowrap text-[12.5px] tabular-nums text-brand-gray">
                  {formatDay(item.createdAt.slice(0, 10))}
                </Td>
                <Td className="text-[12.5px] text-brand-gray">
                  <span title={item.dispatchers.join(", ")} className="block max-w-[180px] truncate">
                    {item.dispatchers.join(", ") || "—"}
                  </span>
                </Td>
                <Td>
                  {item.hasSecurityFinding ? (
                    <Tooltip content="Algún punto de seguridad del 1 al 8 es positivo">
                      <span className="inline-flex items-center gap-1 text-[12px] font-medium text-brand-red-dark">
                        <ShieldAlert aria-hidden className="h-3.5 w-3.5" />
                        Hallazgo
                      </span>
                    </Tooltip>
                  ) : (
                    <span className="text-[12px] text-faint">—</span>
                  )}
                </Td>
                <Td>
                  <DiscrepancyStatusBadge status={item.status} />
                </Td>
                <Td>
                  <div className="flex h-7 items-center justify-end gap-1" onClick={(event) => event.stopPropagation()}>
                    <RowAction label={`Ver resumen de ${item.number}`} icon={Eye} onClick={() => onOpenSummary(item.id)} />
                    <RowAction label={`Documento oficial ${item.number}`} icon={FileText} onClick={() => onOpenDocument(item.id)} />
                  </div>
                </Td>
              </Row>
            );
          })}
        </tbody>
      </DataTable>
    </div>
  );
}
