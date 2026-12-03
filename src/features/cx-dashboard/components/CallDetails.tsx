import { Radio } from "lucide-react";
import { useDashboard } from "../dashboardContext";
import { useApplyFilter } from "../filters";
import { C, NUM, SERIES, T, n } from "../styles";
import { Delta, Panel } from "./primitives";

/**
 * Por dónde entra el trabajo.
 *
 * ------------------------------------------------------------------
 * POR QUÉ SE FUE EL MEDIDOR
 * ------------------------------------------------------------------
 * Había un semicírculo con «2.000 en la ventana» en el centro. No significaba
 * nada: no tenía máximo, ni escala, ni referencia contra la cual leer el arco.
 * Un velocímetro sin techo es adorno con forma de instrumento.
 *
 * Lo reemplaza una lista a ancho completo, una fila por canal, con la barra
 * ocupando el espacio que antes gastaba el arco. La comparación que importa
 * —cuál pesa más— la hace el largo, que es para lo que existe una barra.
 */

export function CallDetails() {
  const applyFilter = useApplyFilter();
  const { channels: CHANNELS, range } = useDashboard();

  const total = CHANNELS.reduce((sum, c) => sum + c.value, 0);
  const max = Math.max(...CHANNELS.map((c) => c.value), 1);
  const top = [...CHANNELS].sort((a, b) => b.value - a.value)[0] as (typeof CHANNELS)[number] | undefined;
  const topShare = total === 0 || !top ? 0 : Math.round((top.value / total) * 100);
  /* La columna de variacion solo existe si algun canal tiene contra que
     compararse. Una columna entera de «—» ocupa ancho para decir, cinco veces,
     que no se sabe. */
  const hasDeltas = CHANNELS.some((c) => c.delta !== null);

  return (
    <Panel
      area="channels"
      icon={Radio}
      title="Tickets por canal"
      hint="Por dónde entran los tickets y cómo cambió respecto al periodo anterior. Click en un canal para ver sus tickets."
      right={<span style={{ ...T.caption, ...NUM, color: C.body }}>{n(total)} tickets</span>}
    >
      <ul className="cx-rows">
        {CHANNELS.map((channel, i) => (
          <li key={channel.label}>
            {/* Canal + desde: la lista cuenta los mismos tickets que la fila (creados en la ventana). */}
            <button
              type="button"
              className="cx-link cx-bar-row"
              title={`Ver los tickets de ${channel.label} de los últimos ${range.days} días`}
              onClick={() =>
                applyFilter({
                  kind: "canal",
                  value: channel.key,
                  from: range.from,
                  label: `los tickets de ${channel.label}`,
                })
              }
            >
              <span className="cx-bar-line">
                <span className="cx-truncate" style={{ flex: 1, ...T.label, color: C.body }}>
                  {channel.label}
                </span>
                {/* Sin ventana anterior no hay variación: un cero afirmaría «no cambió». */}
                {hasDeltas && (
                  <span style={{ minWidth: 46, flexShrink: 0, textAlign: "right" }}>
                    {channel.delta === null ? (
                      <span style={{ ...T.caption, color: C.soft }} title="Sin datos del periodo anterior">
                        —
                      </span>
                    ) : (
                      <Delta value={channel.delta} />
                    )}
                  </span>
                )}
                {/* El largo de la barra se compara contra el canal mayor; el porcentaje, contra el total. */}
                <span style={{ minWidth: 30, flexShrink: 0, textAlign: "right", ...T.caption, ...NUM, color: C.soft }}>
                  {total === 0 ? "—" : `${Math.round((channel.value / total) * 100)}%`}
                </span>
                <span
                  style={{
                    minWidth: 28,
                    flexShrink: 0,
                    textAlign: "right",
                    ...T.label,
                    ...NUM,
                    fontWeight: 600,
                    color: C.ink,
                  }}
                >
                  {n(channel.value)}
                </span>
              </span>
              <span aria-hidden className="cx-track">
                <span
                  style={{
                    width: `${(channel.value / max) * 100}%`,
                    borderRadius: 99,
                    background: SERIES[i % SERIES.length],
                  }}
                />
              </span>
            </button>
          </li>
        ))}
      </ul>

      <p className="cx-foot cx-truncate">
        {top ? `${top.label} concentra el ${topShare}%` : "Sin tickets en la ventana."}
      </p>
    </Panel>
  );
}
