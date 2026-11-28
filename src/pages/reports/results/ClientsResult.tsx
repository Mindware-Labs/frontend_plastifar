import type { ClientsReport } from "../../../api/reports";
import { DataTable, HeadRow, Row, Td, Th } from "../../../components/ui/DataTable";
import type { ReportDefinition } from "../../../types/reports";
import { StatTile } from "../StatTile";
import { Empty, TILE_GRID_PHONE } from "./shared";

export function ClientsResult({
  data,
}: {
  report: ReportDefinition;
  data: ClientsReport;
}) {
  return (
    <>
      <div className={`mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 ${TILE_GRID_PHONE}`}>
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
