import { Users } from "lucide-react";
import { useMemo, useState } from "react";
import { colorIndex, useDashboard } from "../dashboardContext";
import { useApplyFilter } from "../filters";
import { AVATAR, C, NUM, T, hueFor, n } from "../styles";
import { Avatar, Panel } from "./primitives";

/**
 * Carga por responsable.
 *
 * Mide lo que el sistema sabe: cuántos cerró cada quien en la ventana, cuántos
 * tiene en cola ahora y cuántos de esos están vencidos. No hay «meta», porque
 * ningún endpoint define una.
 *
 * Los vencidos son el dato que hace accionable el panel — cerrar mucho con ocho
 * vencidos encima no es buen desempeño, es una cola mal repartida — y son lo
 * único rojo de la caja. Cero vencidos NO se pinta de verde: la ausencia de un
 * problema no es un logro que merezca color.
 */

const ORDERS = ["Resueltos", "En cola", "Vencidos"] as const;
type Order = (typeof ORDERS)[number];

/** A partir de aquí la lista se parte en dos columnas para caber sin scroll. */
const ONE_COLUMN_MAX = 4;

/** Cuántas personas caben: dos columnas de cuatro filas. */
const MAX_ROWS = 8;

export function AgentPerformance() {
  const applyFilter = useApplyFilter();
  const { agents: AGENTS } = useDashboard();
  const [sortBy, setSortBy] = useState<Order>("Resueltos");
  const sorted = useMemo(() => {
    const list = [...AGENTS];
    /* El servidor manda a todos los que tienen trabajo; el recorte va DESPUÉS
       de ordenar, para que «Vencidos» muestre a quien más vencidos tiene aunque
       no esté entre los que más resolvieron. */
    if (sortBy === "Vencidos") list.sort((a, b) => b.overdue - a.overdue);
    else if (sortBy === "En cola") list.sort((a, b) => b.open - a.open);
    else list.sort((a, b) => b.closed - a.closed);
    return list.slice(0, MAX_ROWS);
  }, [AGENTS, sortBy]);

  const maxClosed = Math.max(...AGENTS.map((a) => a.closed), 1);
  /* Ordenado por vencidos, el click abre los vencidos de la persona; si no, su cola. */
  const overdueView = sortBy === "Vencidos";

  /* En dos columnas se lee bajando por la primera y luego por la segunda. */
  const split = sorted.length > ONE_COLUMN_MAX;
  const half = Math.ceil(sorted.length / 2);
  const columns = split ? [sorted.slice(0, half), sorted.slice(half)] : [sorted];

  return (
    <Panel
      area="agents"
      icon={Users}
      title="Carga por responsable"
      hint="Por responsable: tickets resueltos en la ventana, su cola de ahora y cuántos de esos están vencidos. Muestra los ocho primeros del orden elegido. Click en una persona para ver su cola (o sus vencidos, si se ordena por vencidos)."
      right={
        <div className="cx-seg" role="group" aria-label="Ordenar por">
          {ORDERS.map((order) => (
            <button
              key={order}
              type="button"
              aria-pressed={sortBy === order}
              title={`Ordenar por ${order.toLowerCase()}`}
              onClick={() => setSortBy(order)}
            >
              {order}
            </button>
          ))}
        </div>
      }
    >
      {AGENTS.length === 0 ? (
        <p className="cx-foot">Nadie tiene tickets en la ventana.</p>
      ) : (
        <div className={`cx-agents ${split ? "cx-agents-split" : ""}`}>
          {columns.map((column, c) => (
            <div key={c} className="cx-agents-col">
              <div aria-hidden className="cx-agent-grid cx-agent-head">
                <span>Responsable</span>
                <span title="Resueltos en la ventana">Res.</span>
                <span title="Abiertos en su cola ahora">Cola</span>
                <span title="Vencidos en su cola ahora">Venc.</span>
              </div>
              <ul className="cx-agents-list">
                {column.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      className="cx-link cx-agent-grid cx-agent-row"
                      title={`Ver ${overdueView ? "los vencidos" : "la cola"} de ${a.name} · ${a.role}`}
                      aria-label={`${a.name}, ${a.role}: ${a.closed} resueltos, ${a.open} en cola, ${a.overdue} vencidos`}
                      onClick={() =>
                        applyFilter({
                          kind: "responsable",
                          value: String(a.id),
                          name: a.name,
                          estado: overdueView ? "vencidos" : "vivos",
                          label: `${overdueView ? "los vencidos" : "la cola"} de ${a.name}`,
                        })
                      }
                    >
                      <span className="cx-agent-who">
                        <Avatar name={a.name} index={colorIndex(a.id, AVATAR.length)} size={26} />
                        <span style={{ minWidth: 0, flex: 1 }}>
                          <span
                            className="cx-truncate"
                            style={{ display: "block", ...T.label, lineHeight: 1.25, fontWeight: 600, color: C.ink }}
                          >
                            {a.name}
                          </span>
                          <span
                            className="cx-truncate"
                            style={{ display: "block", ...T.caption, lineHeight: 1.25, color: C.soft }}
                          >
                            {a.role}
                          </span>
                          {/* Cuánto cerró contra quien más cerró: la barra compara a las personas entre sí. */}
                          <span aria-hidden className="cx-agent-bar">
                            <span
                              style={{ width: `${(a.closed / maxClosed) * 100}%`, background: hueFor("cumplido").mark }}
                            />
                          </span>
                        </span>
                      </span>
                      <span style={{ ...T.label, ...NUM, fontWeight: 600, color: C.ink }}>{n(a.closed)}</span>
                      <span style={{ ...T.label, ...NUM, color: C.body }}>{n(a.open)}</span>
                      <span
                        style={{
                          ...T.label,
                          ...NUM,
                          fontWeight: a.overdue === 0 ? 400 : 700,
                          color: a.overdue === 0 ? C.soft : hueFor("vencido").color,
                        }}
                      >
                        {n(a.overdue)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}
