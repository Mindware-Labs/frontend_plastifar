import type { SlaDeadline, SlaReport, SlaRow } from "../../../api/reports";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import { useIsMobile } from "../../../hooks/useIsMobile";
import type { ReportDefinition } from "../../../types/reports";
import type { ReportCriteria } from "../ReportFilters";
import { StatTile } from "../StatTile";
import { fmtHours, fmtPct } from "../summary/format";
import { Empty, MetricCardList, ReportScopeNotice, SectionTitle, TILE_GRID_PHONE } from "./shared";

interface SlaColumn {
  label: string;
  value: (row: SlaRow) => string;
}

function deadlineColumns(pick: (row: SlaRow) => SlaDeadline): SlaColumn[] {
  return [
    { label: "En plazo", value: (r) => String(pick(r).met) },
    { label: "Fuera de plazo", value: (r) => String(pick(r).breached) },
    { label: "Pendientes", value: (r) => String(pick(r).pending) },
    { label: "Cumplimiento", value: (r) => fmtPct(pick(r).compliance) },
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
        { label: "Tiempo medio", value: (r) => fmtHours(r.firstResponse.averageHours) },
      ];
    case "tiempo-medio-resolucion":
      return [
        { label: "Resueltos", value: (r) => String(r.resolution.resolved) },
        { label: "Tiempo medio", value: (r) => fmtHours(r.resolution.averageHours) },
      ];
    default:
      return [
        { label: "Con espera", value: (r) => String(r.waiting.tickets) },
        { label: "En espera ahora", value: (r) => String(r.waiting.now) },
        { label: "Espera total", value: (r) => fmtHours(r.waiting.hours) },
        { label: "Media por ticket", value: (r) => fmtHours(r.waiting.averageHours) },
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
  // Up to six columns: on phones each department or topic becomes a card with labelled figures.
  const phone = useIsMobile(639);
  if (phone) {
    const card = (row: SlaRow, key: string, total = false) => ({
      key,
      title: total ? "Total del período" : row.name,
      aside: `${row.tickets} ${row.tickets === 1 ? "ticket" : "tickets"}`,
      metrics: columns.map((column) => ({ label: column.label, value: column.value(row) })),
      total,
    });
    return (
      <MetricCardList
        label={label}
        items={[
          ...rows.map((row) => card(row, String(row.id ?? "none"))),
          card(totals, "__total", true),
        ]}
      />
    );
  }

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
        value={fmtPct(deadline.compliance)}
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
            value={fmtHours(totals.firstResponse.averageHours)}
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
            value={fmtHours(totals.resolution.averageHours)}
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
          <StatTile label="Espera total" value={fmtHours(totals.waiting.hours)} hint="Esperas ya terminadas" />
          <StatTile label="Tickets con espera" value={String(totals.waiting.tickets)} />
          <StatTile label="Media por ticket" value={fmtHours(totals.waiting.averageHours)} />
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
      <div className={`mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4 ${TILE_GRID_PHONE}`}>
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
