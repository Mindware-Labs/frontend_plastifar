import { Layers } from "lucide-react";
import { nombreDeEstado } from "../../../api/dashboard";
import { useDashboard } from "../dashboardContext";
import { useApplyFilter } from "../filters";
import { C, NUM, T, n } from "../styles";
import { Panel } from "./primitives";

/**
 * Estados de tickets, repartidos por antigüedad.
 *
 * ==================================================================
 * POR QUÉ LLEVA LA EDAD Y NO SÓLO EL CONTEO
 * ==================================================================
 * El reparto por estado a secas ya vive en «Cumplimiento de plazo». Repetirlo
 * acá sería gastar una tarjeta del tablero en un dato que la persona ya tiene
 * dos columnas más allá.
 *
 * Lo que ninguna otra caja contesta es DÓNDE SE ATASCAN. Un estado con pocos
 * tickets pero todos viejos es un cuello de botella; uno con muchos pero
 * frescos es un día ocupado. Sin la edad, los dos se ven idénticos, y son
 * problemas opuestos: al primero le falta gente, al segundo no le falta nada.
 *
 * ==================================================================
 * ES UNA ESCALA, NO CATEGORÍAS
 * ==================================================================
 * Los tres tramos están ordenados: menos de un día, uno a tres, más de tres.
 * Eso obliga a un solo tono en tres claridades, y prohíbe tres colores
 * distintos — con hues sueltos, «más de 3 días» no se leería como el extremo de
 * nada, sólo como una tercera categoría cualquiera.
 *
 * Más oscuro es más viejo, que es lo que hace que el atasco salte a la vista:
 * la fila con más tinta es la fila con el problema.
 */

/**
 * Un solo tono, tres claridades. Ordenadas y monótonas, como manda una escala.
 *
 * ------------------------------------------------------------------
 * POR QUÉ EL LÍMITE LO PONE UN FILETE Y NO EL RELLENO
 * ------------------------------------------------------------------
 * El primer escalón era #C3D2F0 y daba 1.27:1 contra la pista de la barra:
 * medido, no estimado. El tramo «menos de 1 día» era prácticamente invisible,
 * que es el peor sitio para perder un dato porque es el tramo SANO —el que dice
 * que ahí no hay problema—.
 *
 * Oscurecerlo hasta 3:1 no es posible manteniendo la escala: tres pasos
 * secuenciales, cada uno a 3:1 del fondo Y separado de su vecino, no caben en un
 * solo tono. Es física del color, no un descuido; forzarlo rompería la
 * monotonía, que es lo único que hace que esto se LEA como una escala.
 *
 * Así que el contraste contra el fondo lo aporta la FORMA: la pista lleva un
 * filete que delimita dónde empieza y acaba el dato. El relleno queda libre para
 * decir solo una cosa —cuán viejo— y la escala se desplaza un paso hacia el
 * oscuro para ganar lo que se pueda sin colisionar entre tramos.
 */
const AGE_STEPS = [
  { key: "fresh" as const, label: "Menos de 1 día", short: "< 1 d", color: "#9CB8E8" },
  { key: "aging" as const, label: "1 a 3 días", short: "1–3 d", color: "#4F7AD0" },
  { key: "stale" as const, label: "Más de 3 días", short: "> 3 d", color: "#1B3F9E" },
];

/** Vista de la lista de tickets (`?estado=`) de cada estado; sin vista, la fila no es pulsable. */
const LIST_VIEW: Record<string, string> = {
  Abierto: "abiertos",
  EnEsperaDelCliente: "espera",
  ReenvioDeProducto: "reenvio",
};

export function TicketByState() {
  const applyFilter = useApplyFilter();

  const { stateAging } = useDashboard();

  /* El servidor manda el nombre del enum —«EnEsperaDelCliente»— porque es su
     identificador estable. La traduccion a algo legible vive en una sola
     funcion para que dos tarjetas no acaben llamando de dos formas distintas
     al mismo estado. */
  const rows = stateAging.map((r) => ({
    ...r,
    state: nombreDeEstado(r.state),
    view: LIST_VIEW[r.state],
    total: r.fresh + r.aging + r.stale,
  }));
  const max = Math.max(...rows.map((r) => r.total), 1);
  const stale = rows.reduce((sum, r) => sum + r.stale, 0);
  const totals = {
    fresh: rows.reduce((sum, r) => sum + r.fresh, 0),
    aging: rows.reduce((sum, r) => sum + r.aging, 0),
    stale,
  };
  const total = rows.reduce((sum, r) => sum + r.total, 0);
  /* El estado con más tickets estancados: es la lectura de la tarjeta en una línea. */
  const worst = [...rows].sort((a, b) => b.stale - a.stale)[0] as (typeof rows)[number] | undefined;

  return (
    <Panel
      area="states"
      icon={Layers}
      title="Estados de tickets"
      hint="Cuántos tickets hay en cada estado y cuánto llevan ahí. Cuanto más oscura la barra, más viejo el ticket. Click en un estado para ver sus tickets."
      right={
        <span className="cx-dup" style={{ ...T.caption, ...NUM, color: C.body }}>
          {n(total)} vivos
        </span>
      }
    >
      <ul className="cx-rows">
        {rows.map((row) => {
          const detail = AGE_STEPS.map((step) => `${step.label.toLowerCase()}: ${n(row[step.key])}`).join(" · ");
          const content = (
            <>
                <span className="cx-bar-line">
                  <span className="cx-truncate" style={{ ...T.label, color: C.body, flex: 1 }}>
                    {row.state}
                  </span>
                  <span style={{ ...T.label, ...NUM, fontWeight: 600, color: C.ink }}>{n(row.total)}</span>
                </span>

                {/* La barra se mide contra el estado más grande, no contra su
                    propio total: así las filas se comparan entre sí. */}
                <span aria-hidden className="cx-track plf-bar-fill" style={{ gap: 2 }}>
                  {AGE_STEPS.filter((step) => row[step.key] > 0).map((step) => (
                    <span
                      key={step.key}
                      style={{ width: `${(row[step.key] / max) * 100}%`, background: step.color }}
                    />
                  ))}
                </span>
            </>
          );
          const view = row.view;
          return (
            <li key={row.state}>
              {view ? (
                <button
                  type="button"
                  className="cx-link cx-bar-row"
                  title={`${row.state} — ${detail}`}
                  aria-label={`${row.state}: ${row.total} tickets (${detail}). Ver en la bandeja`}
                  onClick={() =>
                    applyFilter({ kind: "estado", value: view, label: `los tickets en ${row.state.toLowerCase()}` })
                  }
                >
                  {content}
                </button>
              ) : (
                <div className="cx-bar-row" style={{ cursor: "default" }} title={`${row.state} — ${detail}`}>
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {/* La leyenda ES el resumen: un panel por tramo de antigüedad, con su cifra. */}
      <div className="cx-ages">
        {AGE_STEPS.map((step) => {
          const count = totals[step.key];
          return (
            <div key={step.key} className="cx-inset cx-age" title={step.label}>
              <span style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                <span aria-hidden className="cx-dot" style={{ background: step.color }} />
                <span className="cx-truncate" style={{ ...T.caption, color: C.body }}>
                  <span aria-hidden>{step.short}</span>
                  <span className="cx-sr">{step.label}</span>
                </span>
              </span>
              <span style={{ display: "flex", alignItems: "baseline", gap: 5 }}>
                <span style={{ ...T.figure, ...NUM, fontSize: 17, color: C.ink }}>{n(count)}</span>
                <span style={{ ...T.caption, ...NUM, color: C.soft }}>
                  {total === 0 ? "—" : `${Math.round((count / total) * 100)}%`}
                </span>
              </span>
            </div>
          );
        })}
      </div>

      <p
        className="cx-foot cx-truncate"
        title={
          worst && worst.stale > 0
            ? `${n(stale)} llevan más de 3 días · el atasco está en ${worst.state.toLowerCase()}`
            : undefined
        }
      >
        {worst && worst.stale > 0 ? (
          <>
            {n(stale)} con +3 días · atasco en{" "}
            <strong style={{ fontWeight: 600, color: C.body }}>{worst.state.toLowerCase()}</strong>
          </>
        ) : total === 0 ? (
          "No hay tickets vivos."
        ) : (
          "Ninguno lleva más de 3 días en su estado."
        )}
      </p>
    </Panel>
  );
}
