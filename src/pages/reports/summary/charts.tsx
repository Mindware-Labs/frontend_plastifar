import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { fmtInt, fmtPct, signed } from "./format";

/* ========================================================================== *
 *  Piezas gráficas del resumen, en HTML y CSS: la hoja se imprime, y el texto
 *  de una barra horizontal sigue siendo texto a cualquier ancho y en papel.
 *  Una sola serie en tinta; el rojo de marca queda para la acción y el error.
 * ========================================================================== */

/* -------------------------------------------------------------------------- */

/**
 * Variación contra el período anterior: flecha, signo y color, los tres, porque
 * el color solo no sobrevive a una impresión en gris. `invert` cuando subir es
 * malo. Null dice por qué no hay comparación en vez de esconder la ranura.
 */
export function Delta({
  value,
  unit,
  invert = false,
  neutral = false,
}: {
  value: number | null;
  unit: "%" | "pp";
  invert?: boolean;
  /** Para cifras donde subir no es ni bueno ni malo (el volumen que entra). */
  neutral?: boolean;
}) {
  if (value === null) {
    return <span className="text-[11px] text-faint">sin base comparable</span>;
  }
  const flat = Math.abs(value) < 0.05;
  const up = value > 0;
  const good = invert ? !up : up;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  const tone =
    flat || neutral
      ? "bg-fill text-subtle"
      : good
        ? "bg-brand-green/10 text-brand-green"
        : "bg-brand-red/10 text-brand-red-dark";

  return (
    <span
      className={`inline-flex h-[19px] shrink-0 items-center gap-0.5 rounded-pill px-1.5 font-heading text-[10.5px] font-semibold tabular-nums ${tone}`}
    >
      <Icon aria-hidden className="h-3 w-3" />
      {flat ? `0 ${unit}` : signed(value, unit)}
    </span>
  );
}

/* -------------------------------------------------------------------------- */

type Slice = { name: string; count: number; previous: number };

/** Etiqueta accesible de una fila: lo mismo que se lee impreso, en una frase. */
function sliceLabel(row: Slice, total: number) {
  const share = total > 0 ? `, ${fmtPct((100 * row.count) / total)} de lo recibido` : "";
  return `${row.name}: ${fmtInt(row.count)} tickets${share}; período anterior ${fmtInt(row.previous)}`;
}

/**
 * Magnitud por categoría, todas, ordenadas de mayor a menor: barras horizontales
 * de una sola serie en tinta (forma «comparar magnitud» de la guía dataviz;
 * secuencial de un tono, sin color de identidad que validar).
 *
 * El período anterior va como una marca vertical sobre la misma escala: se lee
 * «creció o bajó» sin una segunda serie de color ni un segundo eje. Cifra, % y
 * «antes» van escritos en cada fila, así que nada depende del puntero —en papel
 * no lo hay— y la lista es su propia tabla de datos.
 */
export function RankedBars({ rows, total }: { rows: Slice[]; total: number }) {
  if (rows.length === 0)
    return <p className="py-4 text-[12.5px] text-faint">Sin tickets en el período.</p>;
  const max = Math.max(1, ...rows.flatMap((r) => [r.count, r.previous]));

  return (
    <figure className="flex flex-col gap-2">
      <ul className="flex flex-col">
        {rows.map((row) => (
          <li
            key={row.name}
            className="grid grid-cols-[minmax(0,13rem)_minmax(0,1fr)_10.5rem] items-center gap-x-3 border-b border-line-soft py-1.5 last:border-b-0 hover:bg-canvas max-sm:grid-cols-[minmax(0,1fr)_auto] print:py-1"
          >
            <span className="sr-only">{sliceLabel(row, total)}</span>
            <span
              aria-hidden
              className="text-[12.5px] leading-snug text-brand-gray print:text-[11px]"
            >
              {row.name}
            </span>
            <span
              aria-hidden
              className="relative h-[10px] rounded-[3px] bg-fill max-sm:order-3 max-sm:col-span-2"
            >
              <span
                className="absolute inset-y-0 left-0 rounded-[3px] bg-ink/75"
                style={{ width: `${(row.count / max) * 100}%` }}
              />
              {row.previous > 0 && (
                <span
                  className="absolute -inset-y-[3px] w-[2px] -translate-x-1/2 rounded-pill bg-brand-gray outline outline-2 outline-white"
                  style={{ left: `${(row.previous / max) * 100}%` }}
                />
              )}
            </span>
            <span
              aria-hidden
              className="whitespace-nowrap text-right text-[12px] tabular-nums text-ink max-sm:row-start-1 max-sm:col-start-2 print:text-[11px]"
            >
              <b className="font-heading font-semibold">{fmtInt(row.count)}</b>
              <span className="ml-1.5 text-faint">
                {total > 0 ? fmtPct((100 * row.count) / total) : ""}
              </span>
              <span className="ml-1.5 inline-block w-[4.5rem] text-[11px] text-faint">
                antes {fmtInt(row.previous)}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <figcaption className="flex items-center gap-1.5 text-[11px] text-faint">
        <span aria-hidden className="inline-block h-[12px] w-[2px] rounded-pill bg-brand-gray" />
        Marca: cifra del período anterior, en la misma escala.
      </figcaption>
    </figure>
  );
}

/**
 * Rampa secuencial de un solo tono (tinta), oscuro → claro. No es una paleta
 * categórica: el Brandbook no tiene cuatro tonos que pasen el validador de
 * dataviz (ver la memoria del proyecto «paleta de gráficas»), así que el orden
 * de la rampa sigue el ORDEN de los datos y la identidad la llevan los rótulos
 * escritos al lado de cada muestra. Luminosidad monótona (L 0,26 → 0,72); el
 * paso más claro queda bajo 3:1 contra el blanco, y por eso cada segmento tiene
 * su fila rotulada con cifra y % —el alivio que exige el validador—.
 */
const RAMP = ["#23232b", "#4d4d57", "#7c7c87", "#a9a9b3"];

/**
 * Parte de un todo con pocas categorías: una barra 100 % apilada (la forma que
 * dataviz pide para parte-de-un-todo, en vez de una dona) con 2 px de blanco
 * entre segmentos, y debajo la leyenda rotulada que es a la vez su tabla:
 * muestra, nombre, cifra, % y período anterior.
 *
 * El orden de `rows` decide qué recibe el tono más oscuro: el servidor manda el
 * canal por magnitud y la prioridad por severidad (de Emergencia a Baja).
 */
export function ShareBar({ rows, total, label }: { rows: Slice[]; total: number; label: string }) {
  if (rows.length === 0 || total === 0)
    return <p className="py-4 text-[12.5px] text-faint">Sin tickets en el período.</p>;
  const sum = rows.reduce((s, r) => s + r.count, 0) || 1;

  return (
    <figure className="flex flex-col gap-3">
      <div
        role="img"
        aria-label={`${label}: ${rows.map((r) => sliceLabel(r, total)).join(". ")}`}
        className="flex h-[14px] w-full gap-[2px] overflow-hidden rounded-[4px]"
      >
        {rows.map((row, i) =>
          row.count === 0 ? null : (
            <span
              key={row.name}
              className="h-full"
              style={{
                width: `${(row.count / sum) * 100}%`,
                backgroundColor: RAMP[Math.min(i, RAMP.length - 1)],
              }}
            />
          ),
        )}
      </div>
      <ul aria-hidden className="flex flex-col">
        {rows.map((row, i) => (
          <li
            key={row.name}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 border-b border-line-soft py-1.5 last:border-b-0 print:py-1"
          >
            <span
              className="h-2.5 w-2.5 rounded-[2px]"
              style={{ backgroundColor: RAMP[Math.min(i, RAMP.length - 1)] }}
            />
            <span className="text-[12.5px] text-brand-gray print:text-[11px]">{row.name}</span>
            <span className="whitespace-nowrap text-right text-[12px] tabular-nums text-ink print:text-[11px]">
              <b className="font-heading font-semibold">{fmtInt(row.count)}</b>
              <span className="ml-1.5 text-faint">{fmtPct((100 * row.count) / total)}</span>
              <span className="ml-1.5 inline-block w-[4.5rem] text-[11px] text-faint">
                antes {fmtInt(row.previous)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
