import type { VerdictsReport } from "../../../api/reports";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import type { ReportDefinition } from "../../../types/reports";
import type { ReportCriteria } from "../ReportFilters";
import { StatTile } from "../StatTile";
import { fmtPct } from "../summary/format";
import { Empty, ReportScopeNotice, SectionTitle } from "./shared";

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

  const share = (count: number, of: number) => fmtPct(of === 0 ? null : Math.round((1000 * count) / of) / 10);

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
