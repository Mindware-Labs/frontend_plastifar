import { useMemo, type ReactNode } from "react";
import { useDashboard } from "../dashboardContext";
import { C, NUM, T, n } from "../styles";
import { Card, CardHead } from "./primitives";
import { SeriesGlyph, TrendChart } from "./TrendChart";

/**
 * Entrado contra resuelto, día a día.
 *
 * ------------------------------------------------------------------
 * LA PREGUNTA QUE EL TABLERO NO CONTESTABA
 * ------------------------------------------------------------------
 * Antes era una sola serie —cuántos tickets entraron— con su promedio dibujado
 * al lado. Eso dice cuánto trabajo llega, que es la mitad de lo que hace falta
 * saber: un pico de entradas no es un problema si ese día también se resolvió
 * mucho, y una entrada tranquila SÍ lo es si no se resolvió nada.
 *
 * La pregunta que decide si la operación se está ahogando es otra: **¿entra más
 * de lo que sale?** Con las dos series juntas se responde de un vistazo, y el
 * saldo de la franja de cifras la responde con un número.
 *
 * ------------------------------------------------------------------
 * LAS CIFRAS SON TAMBIÉN LA LEYENDA
 * ------------------------------------------------------------------
 * Cada total lleva al lado la muestra de su serie —el mismo trazo que en la
 * gráfica—. Una leyenda aparte, abajo, repetía los dos nombres lejos de
 * donde se leen los números; aquí nombre, muestra y total son una sola pieza.
 * El saldo va separado por un filete porque no es una tercera serie: es la
 * conclusión de las otras dos.
 *
 * ------------------------------------------------------------------
 * UN SOLO EJE
 * ------------------------------------------------------------------
 * Las dos series miden lo mismo —tickets por día— así que comparten escala. Un
 * segundo eje dejaría que cualquiera de las dos pareciera mayor con sólo
 * elegir los topes, y el cruce entre ellas dejaría de significar algo.
 */
export function TicketTrend() {
  const { trend, range } = useDashboard();

  const totalIn = useMemo(() => trend.reduce((a, d) => a + d.opened, 0), [trend]);
  const totalOut = useMemo(() => trend.reduce((a, d) => a + d.closed, 0), [trend]);
  const net = totalIn - totalOut;

  /* El promedio diario de entrada, sobre la ventana completa y no sobre los
     días con movimiento: un día sin tickets también es un día de la ventana. */
  const average = trend.length === 0 ? 0 : totalIn / trend.length;

  return (
    <Card className="cx-hover">
      <CardHead
        title="Entrados y resueltos"
        hint="Entrados contra resueltos, día a día. La línea azul continua son los entrados; la verde punteada, los resueltos. Pasa el cursor por la gráfica, o enfócala y usa las flechas, para ver el detalle de cada día. Cuando la azul va por encima de la verde, la cola crece."
        right={<span style={{ ...T.caption, color: C.soft }}>Últimos {range.days} días</span>}
      />

      <dl className="cx-trend-figures">
        <Figure label="Entrados" glyph={<SeriesGlyph serie="entered" />} value={n(totalIn)} />
        <Figure label="Resueltos" glyph={<SeriesGlyph serie="closed" />} value={n(totalOut)} />
        <Figure
          className="cx-trend-net"
          label="Saldo neto"
          value={net > 0 ? `+${n(net)}` : net < 0 ? `−${n(-net)}` : "0"}
          note={
            net > 0
              ? "entraron más de los que se resolvieron"
              : net < 0
                ? "se resolvieron más de los que entraron"
                : "se resolvieron tantos como entraron"
          }
        />
      </dl>

      <TrendChart points={trend} average={average} />
    </Card>
  );
}

function Figure({
  label,
  value,
  glyph,
  note,
  className,
}: {
  label: string;
  value: string;
  glyph?: ReactNode;
  note?: string;
  className?: string;
}) {
  return (
    <div className={className} style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
      <dt style={{ display: "flex", alignItems: "center", gap: 6, height: 16, ...T.caption, color: C.body }}>
        {glyph}
        {label}
      </dt>
      <dd style={{ margin: 0, display: "flex", alignItems: "baseline", gap: 8, minWidth: 0 }}>
        <span style={{ ...T.figure, ...NUM, color: C.ink }}>{value}</span>
        {note && <span style={{ ...T.caption, color: C.soft }}>{note}</span>}
      </dd>
    </div>
  );
}
