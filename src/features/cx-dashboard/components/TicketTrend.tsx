import { Activity } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { useDashboard } from "../dashboardContext";
import { C, NUM, T, n } from "../styles";
import { Panel } from "./primitives";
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
 * Van en cuatro celdas iguales: las dos series, su saldo y el promedio.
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
    <Panel
      area="trend"
      icon={Activity}
      title="Entrados y resueltos"
      hint="Entrados contra resueltos, día a día. La línea azul continua son los entrados; la verde punteada, los resueltos. Pasa el cursor por la gráfica, o enfócala y usa las flechas, para ver el detalle de cada día. Cuando la azul va por encima de la verde, la cola crece."
      right={<span style={{ ...T.caption, color: C.soft }}>Últimos {range.days} días</span>}
    >
      <dl className="cx-trend-figures">
        <Figure label="Entrados" glyph={<SeriesGlyph serie="entered" />} value={n(totalIn)} />
        <Figure label="Resueltos" glyph={<SeriesGlyph serie="closed" />} value={n(totalOut)} />
        <Figure
          label="Saldo neto"
          value={net > 0 ? `+${n(net)}` : net < 0 ? `−${n(-net)}` : "0"}
          note={
            net > 0
              ? "la cola creció"
              : net < 0
                ? "la cola bajó"
                : "la cola quedó igual"
          }
        />
        <Figure
          label="Promedio diario"
          title="Promedio de tickets entrados por día; es la línea de puntos de la gráfica"
          glyph={<AverageGlyph />}
          value={n(average, 1)}
          note="entrados"
        />
      </dl>

      <TrendChart points={trend} average={average} />
    </Panel>
  );
}

function Figure({
  label,
  value,
  glyph,
  note,
  title,
}: {
  label: string;
  value: string;
  glyph?: ReactNode;
  note?: string;
  title?: string;
}) {
  return (
    <div className="cx-figure" title={title}>
      <dt>
        {glyph}
        <span className="cx-truncate">{label}</span>
      </dt>
      <dd>
        <span style={{ ...T.figure, ...NUM, color: C.ink }}>{value}</span>
        {note && (
          <span className="cx-figure-note" title={note}>
            {note}
          </span>
        )}
      </dd>
    </div>
  );
}

/** Muestra de la línea de puntos del promedio, igual que en la gráfica. */
function AverageGlyph() {
  return (
    <svg width="24" height="12" viewBox="0 0 24 12" aria-hidden style={{ flexShrink: 0 }}>
      <line x1="1" x2="23" y1="6" y2="6" stroke={C.faintMark} strokeWidth="2" strokeDasharray="2 3" />
    </svg>
  );
}
