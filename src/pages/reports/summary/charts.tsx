import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { SummaryReport } from "../../../api/reports";
import { bucketLabel, fmtInt, fmtPct, signed } from "./format";
import { SERIES } from "./palette";

/* ========================================================================== *
 *  Gráficos del resumen, en HTML y CSS — no SVG escalado ni recharts.
 *
 *  La hoja se imprime. Un SVG con viewBox fijo encoge su texto con el ancho
 *  (ilegible en teléfono) y el contenedor responsivo de recharts se mide antes
 *  de que el navegador maquete la página impresa: sale cortado o en blanco.
 *  Columnas de flexbox con alto en porcentaje se redibujan solas a cualquier
 *  ancho, en pantalla y en papel, y su texto sigue siendo texto.
 *
 *  Color (validado con validate_palette.js de la skill dataviz):
 *  - «Recibidos» es la serie de CONTEXTO: gris de filete (#a1a1aa). Falla el
 *    piso de croma a propósito —no es una identidad, es el fondo contra el que
 *    se lee la otra— y lleva leyenda, rótulo y tabla, que es el alivio que pide
 *    su contraste de 2,7:1.
 *  - «Resueltos» es brand-green: ΔE 17,7 en protanopía contra ese gris.
 *  - El cumplimiento es una sola serie en tinta: no compite por color.
 *  El rojo de marca no aparece: queda para la acción primaria y el error.
 * ========================================================================== */

const { RECEIVED, RESOLVED } = SERIES;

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

export function Legend({
  items,
}: {
  items: { label: string; color: string; shape?: "bar" | "dot" }[];
}) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5 text-[11.5px] text-subtle">
          <span
            aria-hidden
            className={item.shape === "dot" ? "h-2 w-2 rounded-pill" : "h-2.5 w-1.5 rounded-[2px]"}
            style={{ backgroundColor: item.color }}
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

/** Cada cuántos cortes va un rótulo de eje, para que nunca se pisen. */
function labelStep(count: number) {
  if (count <= 8) return 1;
  if (count <= 16) return 2;
  return Math.ceil(count / 8);
}

/**
 * Entrada contra salida por corte: dos columnas por fecha, la gris es lo que
 * entró y la verde lo que se resolvió. Barras pareadas y no apiladas: la
 * pregunta es si la salida alcanza a la entrada, y eso se lee comparando alturas
 * vecinas desde una misma base.
 */
export function VolumeColumns({ data }: { data: SummaryReport }) {
  const rows = data.trend;
  const max = Math.max(1, ...rows.flatMap((r) => [r.created, r.resolved]));
  const step = labelStep(rows.length);
  const ticks = niceTicks(max);

  return (
    <figure className="flex flex-col gap-2">
      <div className="relative h-[180px] pl-7 print:h-[150px]">
        {/* Rejilla: tres filetes, recesivos. */}
        {ticks.map((tick) => (
          <div
            key={tick}
            aria-hidden
            className="absolute left-7 right-0 border-t border-line-soft"
            style={{ bottom: `${(tick / ticks[ticks.length - 1]) * 100}%` }}
          >
            <span className="absolute -left-7 -top-[7px] w-6 text-right text-[10px] tabular-nums text-faint">
              {fmtInt(tick)}
            </span>
          </div>
        ))}
        <div className="absolute inset-y-0 left-7 right-0 flex items-end gap-[2px] border-b border-line">
          {rows.map((row) => {
            const top = ticks[ticks.length - 1];
            return (
              <div
                key={row.bucket}
                className="group relative flex h-full min-w-0 flex-1 items-end justify-center gap-[2px]"
              >
                <span
                  className="w-full max-w-[14px] rounded-t-[3px]"
                  style={{
                    height: `${(row.created / top) * 100}%`,
                    backgroundColor: RECEIVED,
                  }}
                />
                <span
                  className="w-full max-w-[14px] rounded-t-[3px]"
                  style={{
                    height: `${(row.resolved / top) * 100}%`,
                    backgroundColor: RESOLVED,
                  }}
                />
                {/* Zona de lectura: más ancha que la barra, con su dato al pasar. */}
                <span
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap
                    rounded-edge border border-line bg-white px-2 py-1 text-[11px] text-brand-gray shadow-panel group-hover:block print:!hidden"
                >
                  <b className="font-heading text-ink">
                    {bucketLabel(row.bucket, data.granularity)}
                  </b>{" "}
                  · {fmtInt(row.created)} recibidos · {fmtInt(row.resolved)} resueltos
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div aria-hidden className="flex gap-[2px] pl-7">
        {rows.map((row, i) => (
          <span
            key={row.bucket}
            className="min-w-0 flex-1 overflow-visible text-center text-[10px] text-faint"
          >
            {i % step === 0 ? (
              /* En telefono, un rotulo de cada dos: a 390 px se pisaban. */
              <span
                className={`inline-block whitespace-nowrap ${i % (step * 2) === 0 ? "" : "max-sm:hidden"}`}
              >
                {bucketLabel(row.bucket, data.granularity)}
              </span>
            ) : null}
          </span>
        ))}
      </div>
      <figcaption className="sr-only">
        Tickets recibidos y resueltos por {granularityNoun(data.granularity)}. La tabla de abajo
        trae las cifras.
      </figcaption>
    </figure>
  );
}

/**
 * Cumplimiento de resolución por corte de la cohorte creada. La línea de
 * referencia es el cumplimiento del PERÍODO, no una meta: el informe no conoce
 * ninguna meta que alguien haya fijado y no la inventa.
 */
export function ComplianceColumns({ data }: { data: SummaryReport }) {
  const rows = data.trend.map((r) => {
    const total = r.resolutionMet + r.resolutionBreached;
    return {
      bucket: r.bucket,
      total,
      value: total === 0 ? null : (100 * r.resolutionMet) / total,
    };
  });
  const overall = data.sla.resolution.compliance;
  const step = labelStep(rows.length);

  return (
    <figure className="flex flex-col gap-2">
      <div className="relative h-[180px] pl-7 print:h-[150px]">
        {[0, 50, 100].map((tick) => (
          <div
            key={tick}
            aria-hidden
            className="absolute left-7 right-0 border-t border-line-soft"
            style={{ bottom: `${tick}%` }}
          >
            <span className="absolute -left-7 -top-[7px] w-6 text-right text-[10px] tabular-nums text-faint">
              {tick}
            </span>
          </div>
        ))}
        {overall !== null && (
          <div
            aria-hidden
            className="absolute left-7 right-0 z-[1] border-t border-dashed border-ink/60"
            style={{ bottom: `${overall}%` }}
          >
            <span className="absolute -top-[17px] right-0 bg-white/90 px-1 text-[10px] font-medium tabular-nums text-ink">
              período {fmtPct(overall)}
            </span>
          </div>
        )}
        <div className="absolute inset-y-0 left-7 right-0 flex items-end gap-[3px] border-b border-line">
          {rows.map((row) => (
            <div
              key={row.bucket}
              className="group relative flex h-full min-w-0 flex-1 items-end justify-center"
            >
              {row.value === null ? (
                <span className="mb-0.5 h-[2px] w-full max-w-[18px] bg-line" />
              ) : (
                <span
                  className="w-full max-w-[18px] rounded-t-[3px] bg-ink/75"
                  style={{ height: `${Math.max(row.value, 1.5)}%` }}
                />
              )}
              <span
                className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap
                  rounded-edge border border-line bg-white px-2 py-1 text-[11px] text-brand-gray shadow-panel group-hover:block print:!hidden"
              >
                <b className="font-heading text-ink">{bucketLabel(row.bucket, data.granularity)}</b>{" "}
                ·{" "}
                {row.value === null
                  ? "sin plazos vencidos ni cumplidos"
                  : `${fmtPct(row.value)} de ${fmtInt(row.total)}`}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden className="flex gap-[3px] pl-7">
        {rows.map((row, i) => (
          <span key={row.bucket} className="min-w-0 flex-1 text-center text-[10px] text-faint">
            {i % step === 0 ? (
              /* En telefono, un rotulo de cada dos: a 390 px se pisaban. */
              <span
                className={`inline-block whitespace-nowrap ${i % (step * 2) === 0 ? "" : "max-sm:hidden"}`}
              >
                {bucketLabel(row.bucket, data.granularity)}
              </span>
            ) : null}
          </span>
        ))}
      </div>
    </figure>
  );
}

function granularityNoun(g: "day" | "week" | "month") {
  return g === "day" ? "día" : g === "week" ? "semana" : "mes";
}

/** Marcas de eje redondas: 1-2-5 por década, tres o cuatro escalones. */
function niceTicks(max: number): number[] {
  const raw = max / 3;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? pow * 10;
  const ticks: number[] = [];
  for (let v = step; v < max + step; v += step) ticks.push(v);
  return [0, ...ticks];
}

/* -------------------------------------------------------------------------- */

/**
 * Barras horizontales de una sola serie: el reparto por motivo, canal o
 * prioridad. Ordenadas por magnitud, con el valor escrito —nunca solo el largo—
 * y, si se da, lo que había en el período anterior.
 */
export function BarList({
  rows,
  total,
}: {
  rows: { name: string; count: number; previous?: number }[];
  total: number;
}) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  if (rows.length === 0)
    return <p className="py-4 text-[12.5px] text-faint">Sin tickets en el período.</p>;

  return (
    <ul className="flex flex-col gap-2">
      {rows.map((row) => (
        <li
          key={row.name}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1"
        >
          <span className="truncate text-[12.5px] text-brand-gray" title={row.name}>
            {row.name}
          </span>
          <span className="text-right text-[12px] tabular-nums text-ink">
            <b className="font-heading font-semibold">{fmtInt(row.count)}</b>
            <span className="ml-1.5 text-faint">
              {total > 0 ? fmtPct((100 * row.count) / total) : ""}
            </span>
            {row.previous !== undefined && (
              <span className="ml-1.5 text-[11px] text-faint">antes {fmtInt(row.previous)}</span>
            )}
          </span>
          <span aria-hidden className="col-span-2 h-[6px] overflow-hidden rounded-pill bg-fill">
            <span
              className="block h-full rounded-pill bg-ink/70"
              style={{ width: `${(row.count / max) * 100}%` }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}
