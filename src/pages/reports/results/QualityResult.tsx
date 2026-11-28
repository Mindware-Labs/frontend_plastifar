import type { QualityReport } from "../../../api/reports";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { formatAmount } from "../../../lib/numbers";
import type { ReportDefinition } from "../../../types/reports";
import type { ReportCriteria } from "../ReportFilters";
import { StatTile } from "../StatTile";
import { Empty, ReportScopeNotice, TILE_GRID_PHONE } from "./shared";

const monthFormat = new Intl.DateTimeFormat("es-DO", { month: "long", year: "numeric" });
/* Phones: «sept 2026» instead of «septiembre de 2026», so the month column leaves room for the three figures. */
const shortMonthFormat = new Intl.DateTimeFormat("es-DO", { month: "short", year: "numeric" });

function monthLabel(key: string, short = false) {
  return (short ? shortMonthFormat : monthFormat).format(new Date(`${key}-01T00:00:00`));
}

/** El movimiento mes a mes. Lo comparten «HCA por período» y «Tiempo de cierre». */
function MonthTable({ data, criteria }: { data: QualityReport; criteria: ReportCriteria }) {
  // Month x counts is a true matrix: on phones it stays a table, with shorter labels.
  const phone = useIsMobile(639);
  if (data.byMonth.length === 0) {
    return (
      <Empty>
        No se abrió ni se cerró ninguna HCA entre el {criteria.from} y el {criteria.to} con estos
        criterios.
      </Empty>
    );
  }

  return (
    <DataTable>
      <thead>
        <HeadRow>
          <Th>Mes</Th>
          <Th className="text-right">Abiertas</Th>
          <Th className="text-right">Cerradas</Th>
          <Th className="text-right">{phone ? "Dif." : "Diferencia"}</Th>
        </HeadRow>
      </thead>
      <tbody>
        {data.byMonth.map((entry) => {
          const balance = entry.opened - entry.closed;
          return (
            <Row key={entry.month}>
              <Td className="text-[12.5px] text-brand-gray first-letter:uppercase">
                {monthLabel(entry.month, phone)}
              </Td>
              <Td className="text-right text-[12.5px] tabular-nums text-brand-gray">
                {entry.opened}
              </Td>
              <Td className="text-right text-[12.5px] tabular-nums text-brand-gray">
                {entry.closed}
              </Td>
              <Td
                className={`text-right text-[12.5px] font-medium tabular-nums ${
                  balance > 0 ? "text-brand-red-dark" : "text-brand-green"
                }`}
              >
                {balance > 0 ? `+${balance}` : balance}
              </Td>
            </Row>
          );
        })}
      </tbody>
      <tfoot>
        <tr className="border-t border-line">
          <th
            scope="row"
            className="px-3 py-2 text-left text-[12.5px] font-medium text-ink"
          >
            {phone ? "Total" : "Total del período"}
          </th>
          <td className="px-3 py-2 text-right text-[12.5px] font-medium tabular-nums text-ink">
            {data.byMonth.reduce((sum, e) => sum + e.opened, 0)}
          </td>
          <td className="px-3 py-2 text-right text-[12.5px] font-medium tabular-nums text-ink">
            {data.byMonth.reduce((sum, e) => sum + e.closed, 0)}
          </td>
          <td className="px-3 py-2 text-right text-[12.5px] font-medium tabular-nums text-ink">
            {data.byMonth.reduce((sum, e) => sum + e.opened - e.closed, 0)}
          </td>
        </tr>
      </tfoot>
    </DataTable>
  );
}

export function QualityResult({
  report,
  data,
  criteria,
}: {
  report: ReportDefinition;
  data: QualityReport;
  criteria: ReportCriteria;
}) {
  if (report.id === "tiempo-cierre-hca") {
    return (
      <>
        <div className={`mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4 ${TILE_GRID_PHONE}`}>
          <StatTile
            label="Tiempo medio de cierre"
            value={data.averageClosureDays === null ? "—" : `${data.averageClosureDays} días`}
            hint={
              data.averageClosureDays === null
                ? "No se cerró ninguna HCA en este recorte"
                : "Desde detectada hasta cerrada"
            }
          />
          <StatTile
            label="HCA cerradas en el período"
            value={String(data.closedInRange)}
            tone={data.closedInRange > 0 ? "green" : "neutral"}
          />
          <StatTile label="HCA abiertas hoy" value={String(data.openNow)} />
          <StatTile
            label="Vencidas hoy"
            value={String(data.overdueNow)}
            tone={data.overdueNow > 0 ? "red" : "neutral"}
          />
        </div>

        {/* El servidor devuelve un unico promedio del periodo, no uno por mes:
            la tabla detalla el movimiento del que sale esa media, que es lo que
            permite juzgar si el promedio significa algo o lo sostienen dos
            cierres sueltos. */}
        <MonthTable data={data} criteria={criteria} />
        <p className="mt-2 text-[12px] text-faint">
          El promedio cubre el período completo. Este detalle mensual es el movimiento sobre el que
          se calcula.
        </p>
      </>
    );
  }

  if (report.id === "creditos-emitidos") {
    return (
      <>
        {!data.credits.scoped && (
          <ReportScopeNotice
            action="report-creditos-scope"
            detail="Una nota de crédito se emite contra un cliente, no contra una línea de producto ni contra el responsable de una HCA. Estas cifras cubren todo el período sin ese recorte."
          />
        )}
        {data.credits.count === 0 ? (
          <Empty>No se aprobó ninguna nota de crédito con estos criterios.</Empty>
        ) : (
          <>
            <div className={`mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 ${TILE_GRID_PHONE}`}>
              <StatTile label="Notas emitidas" value={String(data.credits.count)} />
              <StatTile label="Monedas distintas" value={String(data.credits.byCurrency.length)} />
              {/* El acumulado mas grande no se puede llamar "total": son monedas
                  distintas y no se suman entre si. Se nombra la moneda. */}
              {data.credits.byCurrency.slice(0, 1).map((entry) => (
                <StatTile
                  key={entry.currency}
                  label={`Acumulado ${entry.currency}`}
                  value={formatAmount(entry.total, entry.currency)}
                  hint={`${entry.count} ${entry.count === 1 ? "nota" : "notas"}`}
                />
              ))}
            </div>

            <DataTable>
            <thead>
              <HeadRow>
                <Th>Moneda</Th>
                <Th className="text-right">Notas</Th>
                <Th className="text-right">Acumulado</Th>
              </HeadRow>
            </thead>
            <tbody>
              {data.credits.byCurrency.map((entry) => (
                <Row key={entry.currency}>
                  <Td className="text-[12.5px] text-brand-gray">{entry.currency}</Td>
                  <Td className="text-right text-[12.5px] tabular-nums text-brand-gray">
                    {entry.count}
                  </Td>
                  <Td className="text-right text-[12.5px] font-medium tabular-nums text-ink">
                    {formatAmount(entry.total, entry.currency)}
                  </Td>
                </Row>
              ))}
            </tbody>
            <tfoot>
              {/* Los montos no se suman entre monedas: el pie totaliza lo unico
                  que se puede totalizar. */}
              <tr className="border-t border-line">
                <th
                  scope="row"
                  className="px-3 py-2 text-left text-[12.5px] font-medium text-ink"
                >
                  Total de notas
                </th>
                <td className="px-3 py-2 text-right text-[12.5px] font-medium tabular-nums text-ink">
                  {data.credits.count}
                </td>
                <td className="px-3 py-2 text-right text-[12px] text-faint">
                  {data.credits.byCurrency.length === 1
                    ? "en una moneda"
                    : `en ${data.credits.byCurrency.length} monedas`}
                </td>
              </tr>
            </tfoot>
            </DataTable>
          </>
        )}
      </>
    );
  }

  // hca-por-periodo
  return (
    <>
      <div className={`mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4 ${TILE_GRID_PHONE}`}>
        <StatTile label="Abiertas en el período" value={String(data.openedInRange)} />
        <StatTile
          label="Cerradas en el período"
          value={String(data.closedInRange)}
          /* Condicional, no fijo. En verde fijo, «0 cerradas» —la peor noticia
             que puede dar este reporte— se pintaba de buena noticia. El color
             dice el veredicto; la categoria ya la dice el rotulo. */
          tone={data.closedInRange > 0 ? "green" : "neutral"}
        />
        <StatTile label="Abiertas hoy" value={String(data.openNow)} />
        <StatTile
          label="Vencidas hoy"
          value={String(data.overdueNow)}
          tone={data.overdueNow > 0 ? "red" : "neutral"}
        />
      </div>

      <MonthTable data={data} criteria={criteria} />
      <p className="mt-2 text-[12px] text-faint">
        Una diferencia positiva significa que se abrieron más HCA de las que se cerraron en ese mes.
      </p>
    </>
  );
}
