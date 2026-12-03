import { Tags } from "lucide-react";
import { useState } from "react";
import { useDashboard } from "../dashboardContext";
import { C, FONT, NUM, SERIES, T, n } from "../styles";
import { Panel } from "./primitives";

/**
 * Por qué se abre un ticket, como barras horizontales ordenadas.
 *
 * Antes era un anillo de cinco segmentos identificados solo por color, y el
 * color salía de la POSICIÓN del tema en la lista: si el orden cambiaba, un
 * tema cambiaba de color. Cinco tonos parecidos en un anillo no se comparan
 * (el ojo no mide ángulos), y quien no distingue esos tonos no podía leerlo.
 *
 * Ahora cada fila lleva su nombre, su cifra y su participación escritos al
 * lado de la barra, así que el color ya no identifica nada: va un solo tono
 * para todas. El largo compara contra el tema mayor; el porcentaje, contra el
 * total visible.
 *
 * Cada fila es un interruptor (aria-pressed): pulsarla saca el tema del total
 * sin salir de la pantalla, y volver a pulsarla lo devuelve. Los porcentajes
 * se recalculan sobre lo que queda incluido.
 */

/** Un solo tono: la identidad la dan los rótulos directos, no el color. */
const BAR = SERIES[0];

export function TicketByCategory() {
  const [off, setOff] = useState<string[]>([]);
  const { topics: TOPICS, topicTotal } = useDashboard();

  const toggle = (label: string) =>
    setOff((current) =>
      current.includes(label) ? current.filter((x) => x !== label) : [...current, label],
    );

  // Orden por cifra, desempate por nombre: el orden no depende de cómo llegue el arreglo.
  const sorted = [...TOPICS].sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, "es"));
  const included = sorted.filter((t) => !off.includes(t.label));
  /* El total es el de TODOS los temas (lo manda el servidor) menos los excluidos aquí:
     sumar solo los cinco dibujados inflaba los porcentajes. Sin `topicTotal`
     (servidor anterior al cambio) se cae a la suma de los cinco. */
  const excluded = sorted.filter((t) => off.includes(t.label)).reduce((sum, t) => sum + t.value, 0);
  const all = topicTotal ?? sorted.reduce((sum, t) => sum + t.value, 0);
  const total = Math.max(all - excluded, 0);
  const max = Math.max(...included.map((t) => t.value), 1);

  return (
    <Panel
      area="topics"
      icon={Tags}
      title="Tickets por tema"
      hint="Los cinco temas con más tickets en la ventana; el total y los porcentajes cuentan todos los temas. Pulsa un tema para excluirlo del total o volver a incluirlo."
      right={
        off.length > 0 ? (
          <button
            type="button"
            onClick={() => setOff([])}
            style={{
              border: "none",
              background: "transparent",
              padding: 0,
              ...T.caption,
              fontFamily: FONT,
              color: C.body,
              cursor: "pointer",
              textDecoration: "underline",
              textUnderlineOffset: 2,
            }}
          >
            Incluir {off.length === 1 ? "el excluido" : `los ${off.length} excluidos`}
          </button>
        ) : (
          <span style={{ ...T.caption, ...NUM, color: C.body }}>{n(total)} tickets</span>
        )
      }
    >
      <ul aria-label="Temas" className="cx-rows">
        {sorted.map((topic) => {
          const isIncluded = !off.includes(topic.label);
          const share = isIncluded && total > 0 ? Math.round((topic.value / total) * 100) : null;
          return (
            <li key={topic.label}>
              <button
                type="button"
                className="cx-link cx-bar-row"
                aria-pressed={isIncluded}
                title={`${topic.label} — ${isIncluded ? "excluir del total" : "incluir en el total"}`}
                onClick={() => toggle(topic.label)}
              >
                <span className="cx-bar-line">
                  <span
                    className="cx-truncate"
                    style={{
                      flex: 1,
                      ...T.label,
                      color: isIncluded ? C.body : C.soft,
                      textDecoration: isIncluded ? "none" : "line-through",
                    }}
                  >
                    {topic.label}
                  </span>
                  <span style={{ flexShrink: 0, ...T.caption, ...NUM, color: C.soft }}>
                    {share === null ? "excluido" : `${share}%`}
                  </span>
                  <span
                    style={{
                      minWidth: 28,
                      flexShrink: 0,
                      textAlign: "right",
                      ...T.label,
                      ...NUM,
                      fontWeight: 600,
                      color: isIncluded ? C.ink : C.soft,
                    }}
                  >
                    {n(topic.value)}
                  </span>
                </span>
                <span aria-hidden className="cx-track">
                  <span
                    style={{
                      width: isIncluded ? `${(topic.value / max) * 100}%` : 0,
                      borderRadius: 99,
                      background: BAR,
                    }}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {sorted.length === 0 && <p className="cx-foot">Sin tickets con tema en la ventana.</p>}
    </Panel>
  );
}
