import { Eye, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { DataTable, HeadRow, Row, Td, Th, type SortDir } from "../../../components/ui/DataTable";
import { RowAction } from "../../../components/ui/RowAction";
import { SelectBox } from "../../../components/ui/SelectBox";
import { formatDay } from "../../../lib/dates";
import { isHcaOverdue } from "../../../lib/quality";
import type { CorrectiveActionSheet } from "../../../types/quality";
import { HcaStatusBadge } from "../StatusBadges";
import type { HcaSortKey } from "./hcaListModel";
import { enterpriseFormDashboardPath } from "../../../lib/enterpriseFormRoutes";

interface HcaTableProps {
  rows: CorrectiveActionSheet[];
  sortOf: (key: HcaSortKey) => { dir: SortDir | null; onToggle: () => void };
  pageState: boolean | "mixed";
  onTogglePage: () => void;
  selectedIds: ReadonlySet<number>;
  onToggleSelect: (id: number) => void;
  onOpenSummary: (id: number) => void;
  onOpenDocument: (id: number) => void;
}

/** Tabla de HCA; la fila abre el resumen lateral y el código, el dashboard en su ticket. */
export function HcaTable({
  rows,
  sortOf,
  pageState,
  onTogglePage,
  selectedIds,
  onToggleSelect,
  onOpenSummary,
  onOpenDocument,
}: HcaTableProps) {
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
            <Th sort={sortOf("numero")}>Código HCA</Th>
            <Th sort={sortOf("cliente")}>Cliente</Th>
            <Th>Línea / Planta</Th>
            <Th>Responsable</Th>
            <Th sort={sortOf("fecha")}>Fecha</Th>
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
                  <SelectBox checked={isChecked} label={`Seleccionar HCA ${item.number}`} onToggle={() => onToggleSelect(item.id)} />
                </Td>
                <Td>
                  <Link
                    to={item.ticketId != null ? enterpriseFormDashboardPath("sheet", item.id, item.ticketId) : `/calidad/hca/${item.id}`}
                    onClick={(event) => event.stopPropagation()}
                    className="whitespace-nowrap font-mono text-[12px] font-medium text-ink hover:text-brand-red"
                  >
                    {item.number}
                  </Link>
                </Td>
                <Td className="text-[12.5px] text-brand-gray">
                  <span title={item.clientName} className="block max-w-[200px] truncate font-medium text-ink">
                    {item.clientName}
                  </span>
                </Td>
                <Td className="text-[12.5px] text-brand-gray">
                  <span className="block max-w-[180px] truncate">
                    {item.productLineName}
                    {item.plantName ? ` · ${item.plantName}` : ""}
                  </span>
                </Td>
                <Td className="text-[12.5px] text-brand-gray">
                  <span title={item.responsibleName} className="block max-w-[170px] truncate">
                    {item.responsibleName}
                  </span>
                </Td>
                <Td className="whitespace-nowrap text-[12.5px] tabular-nums text-brand-gray">
                  {formatDay(item.detectedAt.slice(0, 10))}
                </Td>
                <Td>
                  <HcaStatusBadge status={item.status} overdue={isHcaOverdue(item)} />
                </Td>
                <Td>
                  <div className="flex h-7 items-center justify-end gap-1" onClick={(event) => event.stopPropagation()}>
                    <RowAction label={`Ver resumen de ${item.number}`} icon={Eye} onClick={() => onOpenSummary(item.id)} />
                    <RowAction
                      label={`Documento oficial ${item.number}`}
                      icon={FileText}
                      onClick={() => onOpenDocument(item.id)}
                    />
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
