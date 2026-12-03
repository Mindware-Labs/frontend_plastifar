import type { AuditReport, AuditSliceReport, AuditSliceRow } from "../../../api/reports";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import { useIsMobile } from "../../../hooks/useIsMobile";
import type { ReportDefinition } from "../../../types/reports";
import type { ReportCriteria } from "../ReportFilters";
import { StatTile } from "../StatTile";
import { Empty, MetricCardList, TILE_GRID_PHONE } from "./shared";

const instantFormat = new Intl.DateTimeFormat("es-DO", { dateStyle: "medium", timeStyle: "short" });

/** Navegador y sistema legibles a partir del user agent; el texto completo queda en el título. */
function browserLabel(userAgent: string | null | undefined): string | null {
  if (!userAgent) return null;
  const has = (token: string) => userAgent.includes(token);
  const browser = has("Edg/")
    ? "Edge"
    : has("OPR/")
      ? "Opera"
      : has("Firefox/")
        ? "Firefox"
        : has("Chrome/")
          ? "Chrome"
          : has("Safari/")
            ? "Safari"
            : null;
  const system = /Windows/.test(userAgent)
    ? "Windows"
    : /Android/.test(userAgent)
      ? "Android"
      : /iPhone|iPad/.test(userAgent)
        ? "iOS"
        : /Mac OS X/.test(userAgent)
          ? "macOS"
          : /Linux/.test(userAgent)
            ? "Linux"
            : null;
  return [browser, system].filter(Boolean).join(" · ") || "Otro";
}

/** «Desde dónde»: IP y navegador. Solo los accesos los traen; el resto llega nulo. */
function Origin({ row }: { row: AuditSliceRow }) {
  if (!row.ipAddress && !row.userAgent) return <span className="text-faint">—</span>;
  return (
    <span title={row.userAgent ?? undefined}>
      {row.ipAddress && <span className="font-mono text-[11.5px]">{row.ipAddress}</span>}
      {row.ipAddress && row.userAgent ? " · " : null}
      {row.userAgent && <span className="text-faint">{browserLabel(row.userAgent)}</span>}
    </span>
  );
}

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
  /* Los reportes de una sola acción traen IP y navegador por fila, y por persona
     cuántas veces y cuándo fue la última: es lo que promete «quién entró, cuándo
     y desde dónde». La bitácora completa no los trae. */
  const slice = data.items.some((item) => "ipAddress" in item);
  const withOrigin = slice && (data.items as AuditSliceRow[]).some((item) => item.ipAddress || item.userAgent);
  const perActor = slice ? (data as AuditSliceReport).byActor : [];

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
              ...(withOrigin
                ? [{ label: "Desde", wide: true, value: <Origin row={item as AuditSliceRow} /> }]
                : []),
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
              {withOrigin && <Th>Desde</Th>}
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
                {withOrigin && (
                  <Td className="whitespace-nowrap text-[12.5px] text-brand-gray">
                    <Origin row={item as AuditSliceRow} />
                  </Td>
                )}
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

      {perActor.length > 0 && (
        <section className="mt-6" aria-label="Por persona">
          <h3 className="mb-2 text-[13px] font-semibold text-ink">Por persona</h3>
          <DataTable>
            <thead>
              <HeadRow>
                <Th>Quién</Th>
                <Th>Veces</Th>
                <Th>Última vez</Th>
              </HeadRow>
            </thead>
            <tbody>
              {perActor.map((row) => (
                <Row key={row.actorId}>
                  <Td className="text-[12.5px] text-brand-gray">
                    {row.actor?.trim() ? row.actor : "Colaborador eliminado"}
                    <span className="font-mono text-[11px] text-faint"> #{row.actorId}</span>
                  </Td>
                  <Td className="text-[12.5px] tabular-nums text-brand-gray">{row.count}</Td>
                  <Td className="whitespace-nowrap text-[12.5px] tabular-nums text-brand-gray">
                    {instantFormat.format(new Date(row.lastAt))}
                  </Td>
                </Row>
              ))}
            </tbody>
          </DataTable>
          {perActor.length >= 20 && (
            <p className="mt-2 text-[12px] text-faint">Las 20 personas con más entradas en el período.</p>
          )}
        </section>
      )}
    </>
  );
}
