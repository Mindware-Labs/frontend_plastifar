import type {
  AuditReport,
  AuditSliceReport,
  ClientsReport,
  QualityReport,
  SlaDeadline,
  SlaReport,
  SlaRow,
  VerdictsReport,
} from "../../api/reports";
import { DataTable, HeadRow, Row, Td, Th } from "../../components/ui/DataTable";
import { formatAmount } from "../../lib/numbers";
import type { ReportDefinition } from "../../types/reports";
import type { ReportCriteria } from "./ReportFilters";
import { useConfigNoticeReceipt } from "../../hooks/useNoticeReceipts";
import { StatTile } from "./StatTile";

/**
 * Un renderizador por reporte, no uno por endpoint.
 *
 * `/api/reports/quality` devuelve de una vez el ritmo mensual, el tiempo medio
 * de cierre y las notas de credito: son tres reportes del catalogo, y el
 * generador ensena solo el que se pidio. Antes la pantalla los apilaba los tres
 * siempre, y quien buscaba uno tenia que recorrer los otros dos.
 */

const monthFormat = new Intl.DateTimeFormat("es-DO", { month: "long", year: "numeric" });

function monthLabel(key: string) {
  return monthFormat.format(new Date(`${key}-01T00:00:00`));
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-8 text-center text-[13.5px] text-faint">{children}</p>;
}

/** Aviso de alcance del reporte: toast, no banner en la página. */
function ReportScopeNotice({ action, detail }: { action: string; detail: string }) {
  useConfigNoticeReceipt(true, action, "Alcance del reporte", detail);
  return null;
}

/** El movimiento mes a mes. Lo comparten «HCA por período» y «Tiempo de cierre». */
function MonthTable({ data, criteria }: { data: QualityReport; criteria: ReportCriteria }) {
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
          <Th className="text-right">Diferencia</Th>
        </HeadRow>
      </thead>
      <tbody>
        {data.byMonth.map((entry) => {
          const balance = entry.opened - entry.closed;
          return (
            <Row key={entry.month}>
              <Td className="text-[12.5px] text-brand-gray first-letter:uppercase">
                {monthLabel(entry.month)}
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
            Total del período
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
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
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
            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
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
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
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

export function ClientsResult({
  data,
}: {
  report: ReportDefinition;
  data: ClientsReport;
}) {
  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatTile label="Clientes en el recorte" value={String(data.total)} />
        <StatTile
          label="Activos"
          value={String(data.active)}
          tone={data.active > 0 ? "green" : "neutral"}
        />
        <StatTile
          label="Sin vendedor"
          value={String(data.withoutSalesRep)}
          tone={data.withoutSalesRep > 0 ? "warn" : "neutral"}
        />
      </div>

      {data.bySalesRep.length === 0 ? (
        <Empty>Ningún vendedor activo tiene cartera con estos criterios.</Empty>
      ) : (
        <DataTable>
          <thead>
            <HeadRow>
              <Th>Vendedor</Th>
              <Th className="text-right">Clientes</Th>
            </HeadRow>
          </thead>
          <tbody>
            {data.bySalesRep.map((entry) => (
              <Row key={entry.salesRep}>
                <Td className="text-[12.5px] text-brand-gray">{entry.salesRep}</Td>
                <Td className="text-right text-[12.5px] tabular-nums text-brand-gray">
                  {entry.clients}
                </Td>
              </Row>
            ))}
          </tbody>
        </DataTable>
      )}
    </>
  );
}

const decimal = new Intl.NumberFormat("es-DO", { maximumFractionDigits: 1 });

function percent(value: number | null): string {
  return value === null ? "—" : `${decimal.format(value)} %`;
}

/** Horas de reloj; por encima de dos días se lee mejor en días. */
function duration(hours: number | null): string {
  if (hours === null) return "—";
  return hours >= 48 ? `${decimal.format(hours / 24)} días` : `${decimal.format(hours)} h`;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-2 mt-6 font-heading text-[13px] font-semibold tracking-[-0.01em] text-ink">
      {children}
    </h3>
  );
}

interface SlaColumn {
  label: string;
  value: (row: SlaRow) => string;
}

function deadlineColumns(pick: (row: SlaRow) => SlaDeadline): SlaColumn[] {
  return [
    { label: "En plazo", value: (r) => String(pick(r).met) },
    { label: "Fuera de plazo", value: (r) => String(pick(r).breached) },
    { label: "Pendientes", value: (r) => String(pick(r).pending) },
    { label: "Cumplimiento", value: (r) => percent(pick(r).compliance) },
  ];
}

/** Las columnas que responden a la pregunta del reporte elegido; el CSV las lleva todas. */
function slaColumns(reportId: string): SlaColumn[] {
  switch (reportId) {
    case "cumplimiento-primera-respuesta":
      return deadlineColumns((r) => r.firstResponse);
    case "cumplimiento-resolucion":
      return deadlineColumns((r) => r.resolution);
    case "tiempo-medio-primera-respuesta":
      return [
        { label: "Respondidos", value: (r) => String(r.firstResponse.responded) },
        { label: "Tiempo medio", value: (r) => duration(r.firstResponse.averageHours) },
      ];
    case "tiempo-medio-resolucion":
      return [
        { label: "Resueltos", value: (r) => String(r.resolution.resolved) },
        { label: "Tiempo medio", value: (r) => duration(r.resolution.averageHours) },
      ];
    default:
      return [
        { label: "Con espera", value: (r) => String(r.waiting.tickets) },
        { label: "En espera ahora", value: (r) => String(r.waiting.now) },
        { label: "Espera total", value: (r) => duration(r.waiting.hours) },
        { label: "Media por ticket", value: (r) => duration(r.waiting.averageHours) },
      ];
  }
}

function SlaTable({
  label,
  rows,
  totals,
  columns,
}: {
  label: string;
  rows: SlaRow[];
  totals: SlaRow;
  columns: SlaColumn[];
}) {
  return (
    <DataTable>
      <thead>
        <HeadRow>
          <Th>{label}</Th>
          <Th className="text-right">Tickets</Th>
          {columns.map((column) => (
            <Th key={column.label} className="text-right">
              {column.label}
            </Th>
          ))}
        </HeadRow>
      </thead>
      <tbody>
        {rows.map((row) => (
          <Row key={row.id ?? "none"}>
            <Td className="text-[12.5px] text-brand-gray">{row.name}</Td>
            <Td className="text-right text-[12.5px] tabular-nums text-brand-gray">{row.tickets}</Td>
            {columns.map((column) => (
              <Td key={column.label} className="text-right text-[12.5px] tabular-nums text-brand-gray">
                {column.value(row)}
              </Td>
            ))}
          </Row>
        ))}
      </tbody>
      <tfoot>
        <tr className="border-t border-line">
          <th scope="row" className="px-3 py-2 text-left text-[12.5px] font-medium text-ink">
            Total del período
          </th>
          <td className="px-3 py-2 text-right text-[12.5px] font-medium tabular-nums text-ink">
            {totals.tickets}
          </td>
          {columns.map((column) => (
            <td
              key={column.label}
              className="px-3 py-2 text-right text-[12.5px] font-medium tabular-nums text-ink"
            >
              {column.value(totals)}
            </td>
          ))}
        </tr>
      </tfoot>
    </DataTable>
  );
}

function DeadlineTiles({ deadline, what }: { deadline: SlaDeadline; what: string }) {
  const decided = deadline.met + deadline.breached;
  return (
    <>
      <StatTile
        label="Cumplimiento"
        value={percent(deadline.compliance)}
        hint={
          deadline.compliance === null
            ? `Ningún plazo de ${what} se cumplió ni venció aún`
            : `Sobre ${decided} con el plazo ya decidido`
        }
      />
      <StatTile
        label="En plazo"
        value={String(deadline.met)}
        tone={deadline.met > 0 ? "green" : "neutral"}
      />
      <StatTile
        label="Fuera de plazo"
        value={String(deadline.breached)}
        tone={deadline.breached > 0 ? "red" : "neutral"}
      />
      <StatTile label="Pendientes" value={String(deadline.pending)} hint="Plazo aún abierto o reloj detenido" />
    </>
  );
}

function SlaTiles({ reportId, totals }: { reportId: string; totals: SlaRow }) {
  switch (reportId) {
    case "cumplimiento-primera-respuesta":
      return <DeadlineTiles deadline={totals.firstResponse} what="respuesta" />;
    case "cumplimiento-resolucion":
      return <DeadlineTiles deadline={totals.resolution} what="resolución" />;
    case "tiempo-medio-primera-respuesta":
      return (
        <>
          <StatTile
            label="Tiempo medio"
            value={duration(totals.firstResponse.averageHours)}
            hint={`Sobre ${totals.firstResponse.responded} con respuesta registrada`}
          />
          <StatTile label="Respondidos" value={String(totals.firstResponse.responded)} />
          <StatTile label="Tickets creados" value={String(totals.tickets)} />
          <StatTile label="Cancelados" value={String(totals.cancelled)} hint="No entran en el promedio" />
        </>
      );
    case "tiempo-medio-resolucion":
      return (
        <>
          <StatTile
            label="Tiempo medio"
            value={duration(totals.resolution.averageHours)}
            hint="Sin contar la espera del cliente"
          />
          <StatTile label="Resueltos" value={String(totals.resolution.resolved)} />
          <StatTile label="Tickets creados" value={String(totals.tickets)} />
          <StatTile label="Cancelados" value={String(totals.cancelled)} hint="No entran en el promedio" />
        </>
      );
    default:
      return (
        <>
          <StatTile label="Espera total" value={duration(totals.waiting.hours)} hint="Esperas ya terminadas" />
          <StatTile label="Tickets con espera" value={String(totals.waiting.tickets)} />
          <StatTile label="Media por ticket" value={duration(totals.waiting.averageHours)} />
          <StatTile
            label="En espera ahora"
            value={String(totals.waiting.now)}
            tone={totals.waiting.now > 0 ? "warn" : "neutral"}
          />
        </>
      );
  }
}

/** Los cinco reportes de SLA comparten datos; cada uno enseña sus cifras y columnas. */
export function SlaResult({
  report,
  data,
  criteria,
}: {
  report: ReportDefinition;
  data: SlaReport;
  criteria: ReportCriteria;
}) {
  if (data.totals.tickets === 0) {
    return (
      <Empty>
        No se creó ningún ticket entre el {criteria.from} y el {criteria.to}
        {data.scoped ? " en los departamentos que puedes ver" : ""}.
      </Empty>
    );
  }

  const columns = slaColumns(report.id);

  return (
    <>
      {data.scoped && (
        <ReportScopeNotice
          action="report-sla-scope"
          detail="Solo cuenta los tickets de los departamentos que puedes ver en la bandeja."
        />
      )}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <SlaTiles reportId={report.id} totals={data.totals} />
      </div>

      <SectionTitle>Por departamento</SectionTitle>
      <SlaTable label="Departamento" rows={data.byDepartment} totals={data.totals} columns={columns} />

      <SectionTitle>Por motivo</SectionTitle>
      <SlaTable label="Motivo" rows={data.byTopic} totals={data.totals} columns={columns} />

      <p className="mt-2 text-[12px] text-faint">
        Cuenta los tickets creados en el período, en horas de reloj. Los cancelados no entran en el
        cumplimiento; un ticket en espera del cliente sin responder queda pendiente porque su reloj
        está detenido, y si se resolvió sin respuesta previa, la solución cuenta como respuesta.
      </p>
    </>
  );
}

export function VerdictsResult({
  data,
  criteria,
}: {
  report: ReportDefinition;
  data: VerdictsReport;
  criteria: ReportCriteria;
}) {
  if (data.resolved === 0) {
    return (
      <Empty>
        No se resolvió ningún ticket entre el {criteria.from} y el {criteria.to}
        {data.scoped ? " en los departamentos que puedes ver" : ""}.
      </Empty>
    );
  }

  const share = (count: number, of: number) => percent(of === 0 ? null : Math.round((1000 * count) / of) / 10);

  return (
    <>
      {data.scoped && (
        <ReportScopeNotice
          action="report-verdicts-scope"
          detail="Solo cuenta los tickets de los departamentos que puedes ver en la bandeja."
        />
      )}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatTile label="Resueltos en el período" value={String(data.resolved)} />
        <StatTile
          label="Veredictos usados"
          value={String(data.byVerdict.filter((v) => v.id !== null).length)}
        />
        <StatTile
          label="Sin veredicto"
          value={String(data.withoutVerdict)}
          tone={data.withoutVerdict > 0 ? "warn" : "neutral"}
          hint={data.withoutVerdict > 0 ? "Cierres de antes de que fuera obligatorio" : undefined}
        />
      </div>

      <SectionTitle>Por veredicto</SectionTitle>
      <DataTable>
        <thead>
          <HeadRow>
            <Th>Veredicto</Th>
            <Th className="text-right">Tickets</Th>
            <Th className="text-right">% de los resueltos</Th>
          </HeadRow>
        </thead>
        <tbody>
          {data.byVerdict.map((verdict) => (
            <Row key={verdict.id ?? "none"}>
              <Td className={`text-[12.5px] ${verdict.id === null ? "text-faint" : "text-brand-gray"}`}>
                {verdict.name}
              </Td>
              <Td className="text-right text-[12.5px] tabular-nums text-brand-gray">{verdict.count}</Td>
              <Td className="text-right text-[12.5px] tabular-nums text-brand-gray">
                {share(verdict.count, data.resolved)}
              </Td>
            </Row>
          ))}
        </tbody>
      </DataTable>

      <SectionTitle>Por motivo</SectionTitle>
      <DataTable>
        <thead>
          <HeadRow>
            <Th>Motivo</Th>
            <Th className="text-right">Resueltos</Th>
            <Th>Veredictos</Th>
          </HeadRow>
        </thead>
        <tbody>
          {data.byTopic.map((topic) => (
            <Row key={topic.id ?? "none"}>
              <Td className="text-[12.5px] text-brand-gray">{topic.name}</Td>
              <Td className="text-right text-[12.5px] tabular-nums text-brand-gray">{topic.resolved}</Td>
              <Td className="text-[12.5px] text-brand-gray">
                {topic.verdicts.map((verdict, index) => (
                  <span key={verdict.id ?? "none"}>
                    {index > 0 && <span className="text-faint"> · </span>}
                    <span className={verdict.id === null ? "text-faint" : undefined}>{verdict.name}</span>{" "}
                    <span className="tabular-nums text-faint">
                      {verdict.count} ({share(verdict.count, topic.resolved)})
                    </span>
                  </span>
                ))}
              </Td>
            </Row>
          ))}
        </tbody>
      </DataTable>

      <p className="mt-2 text-[12px] text-faint">
        Cuenta los tickets resueltos en el período, con el veredicto que tienen hoy. Un ticket reabierto
        sale del reporte hasta que se vuelve a resolver.
      </p>
    </>
  );
}

const instantFormat = new Intl.DateTimeFormat("es-DO", { dateStyle: "medium", timeStyle: "short" });

export function AuditSliceResult({
  data,
  criteria,
}: {
  report: ReportDefinition;
  data: AuditReport | AuditSliceReport;
  criteria: ReportCriteria;
}) {
  if (data.total === 0) {
    return (
      <Empty>
        No se registró ninguna entrada entre el {criteria.from} y el {criteria.to}.
      </Empty>
    );
  }

  return (
    <>
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatTile label="Entradas en el período" value={String(data.total)} />
        <StatTile label="Personas distintas" value={String(data.byActor.length)} />
        <StatTile label="Tipos de acción" value={String(data.byAction.length)} />
      </div>

      <DataTable>
        <thead>
          <HeadRow>
            <Th>Cuándo</Th>
            <Th>Quién</Th>
            <Th>Acción</Th>
            <Th>Sobre</Th>
          </HeadRow>
        </thead>
        <tbody>
          {data.items.map((item) => (
            <Row key={item.id}>
              <Td className="whitespace-nowrap text-[12.5px] tabular-nums text-brand-gray">
                {instantFormat.format(new Date(item.createdAt))}
              </Td>
              <Td className="text-[12.5px] text-brand-gray">
                {item.actor?.trim() ? item.actor : "Colaborador eliminado"}
                <span className="font-mono text-[11px] text-faint"> #{item.actorId}</span>
              </Td>
              <Td className="text-[12.5px] text-brand-gray">{item.action}</Td>
              <Td className="text-[12.5px] text-faint">
                {item.entity}
                {item.subjectLabel ? (
                  <span className="text-brand-gray"> · {item.subjectLabel}</span>
                ) : null}
                <span className="font-mono text-[11px] text-faint"> #{item.entityId}</span>
              </Td>
            </Row>
          ))}
        </tbody>
      </DataTable>

      {data.total > data.items.length && (
        <p className="mt-2 text-[12px] text-faint">
          Se muestran las {data.items.length} más recientes de {data.total}. «Exportar CSV» genera
          el período completo en el servidor, no solo esta página.
        </p>
      )}
    </>
  );
}
