import type { AuditReport, AuditSliceReport } from "../../../api/reports";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import { useIsMobile } from "../../../hooks/useIsMobile";
import type { ReportDefinition } from "../../../types/reports";
import type { ReportCriteria } from "../ReportFilters";
import { StatTile } from "../StatTile";
import { Empty, MetricCardList, TILE_GRID_PHONE } from "./shared";

const instantFormat = new Intl.DateTimeFormat("es-DO", { dateStyle: "medium", timeStyle: "short" });

export function AuditSliceResult({
  data,
  criteria,
}: {
  report: ReportDefinition;
  data: AuditReport | AuditSliceReport;
  criteria: ReportCriteria;
}) {
  const phone = useIsMobile(639);
  if (data.total === 0) {
    return (
      <Empty>
        No se registró ninguna entrada entre el {criteria.from} y el {criteria.to}.
      </Empty>
    );
  }

  // 1-based position of the first row on this page, for the "a–b de X" footnote.
  const firstShown = (data.page - 1) * data.pageSize + 1;

  return (
    <>
      <div className={`mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 ${TILE_GRID_PHONE}`}>
        <StatTile label="Entradas en el período" value={String(data.total)} />
        <StatTile label="Personas distintas" value={String(data.byActor.length)} />
        <StatTile label="Tipos de acción" value={String(data.byAction.length)} />
      </div>

      {phone ? (
        /* A log entry reads as a sentence, not a matrix: action first, then who, when and on what. */
        <MetricCardList
          label="Entradas de la bitácora"
          items={data.items.map((item) => ({
            key: String(item.id),
            title: item.action,
            metrics: [
              { label: "Cuándo", value: instantFormat.format(new Date(item.createdAt)) },
              {
                label: "Quién",
                value: (
                  <>
                    {item.actor?.trim() ? item.actor : "Colaborador eliminado"}
                    <span className="font-mono text-[11px] text-faint"> #{item.actorId}</span>
                  </>
                ),
              },
              {
                label: "Sobre",
                wide: true,
                value: (
                  <span className="text-faint">
                    {item.entity}
                    {item.subjectLabel ? (
                      <span className="text-brand-gray"> · {item.subjectLabel}</span>
                    ) : null}
                    <span className="font-mono text-[11px] text-faint"> #{item.entityId}</span>
                  </span>
                ),
              },
            ],
          }))}
        />
      ) : (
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
      )}

      {data.total > data.items.length && (
        <p className="mt-2 text-[12px] text-faint">
          Entradas {firstShown}–{firstShown + data.items.length - 1} de {data.total}. «Exportar CSV»
          genera el período completo en el servidor, no solo esta página.
        </p>
      )}
    </>
  );
}
