import { Eye, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { DataTable, HeadRow, Row, Td, Th, type SortDir } from "../../../components/ui/DataTable";
import { RowAction } from "../../../components/ui/RowAction";
import { SelectBox } from "../../../components/ui/SelectBox";
import { formatDay } from "../../../lib/dates";
import { formatAmount } from "../../../lib/numbers";
import type { WithdrawalSummary } from "../../../types/withdrawals";
import { WithdrawalStatusBadge } from "../WithdrawalStatusBadge";
import type { WithdrawalSortKey } from "./withdrawalListModel";
import { enterpriseFormDashboardPath } from "../../../lib/enterpriseFormRoutes";

interface WithdrawalTableProps {
  rows: WithdrawalSummary[];
  sortOf: (key: WithdrawalSortKey) => { dir: SortDir | null; onToggle: () => void };
  pageState: boolean | "mixed";
  onTogglePage: () => void;
  selectedIds: ReadonlySet<number>;
  onToggleSelect: (id: number) => void;
  onOpenSummary: (id: number) => void;
  onOpenDocument: (id: number) => void;
}

/** Tabla de solicitudes de retiro; la fila abre el resumen lateral y el número, el dashboard en su ticket. */
export function WithdrawalTable({
  rows,
  sortOf,
  pageState,
  onTogglePage,
  selectedIds,
  onToggleSelect,
  onOpenSummary,
  onOpenDocument,
}: WithdrawalTableProps) {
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
            <Th sort={sortOf("cliente")}>Cliente</Th>
            <Th sort={sortOf("fecha")}>Fecha</Th>
            <Th>Motivo</Th>
            <Th>Registrado por</Th>
            <Th sort={sortOf("valor")} className="text-right">
              Valor
            </Th>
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
                    label={`Seleccionar solicitud ${item.number}`}
                    onToggle={() => onToggleSelect(item.id)}
                  />
                </Td>
                <Td>
                  <Link
                    to={enterpriseFormDashboardPath("withdrawal", item.id, item.ticketId)}
                    onClick={(event) => event.stopPropagation()}
                    className="whitespace-nowrap font-mono text-[12px] font-medium text-ink hover:text-brand-red"
                  >
                    {item.number}
                  </Link>
                  <span className="block font-mono text-[11px] text-faint">{item.ticketNumber}</span>
                </Td>
                <Td className="text-[12.5px] text-brand-gray">
                  <span title={item.clientName} className="block max-w-[200px] truncate">
                    {item.clientName}
                  </span>
                </Td>
                <Td className="whitespace-nowrap text-[12.5px] tabular-nums text-brand-gray">{formatDay(item.requestDate)}</Td>
                <Td className="whitespace-nowrap text-[12.5px] text-brand-gray">
                  {item.reason}
                  {item.errorOrigin && (
                    <span className="block text-[11.5px] text-faint">Error de {item.errorOrigin.toLowerCase()}</span>
                  )}
                </Td>
                <Td className="whitespace-nowrap text-[12.5px] text-brand-gray">{item.requestedByName}</Td>
                <Td className="whitespace-nowrap text-right text-[12.5px] tabular-nums text-ink">
                  {item.currency ? formatAmount(item.totalValue, item.currency) : <span className="text-faint">—</span>}
                </Td>
                <Td>
                  <WithdrawalStatusBadge status={item.status} />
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
