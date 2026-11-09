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
        /* Nombre en su propia línea, completo: en papel no hay puntero para un
           «…», y al lado de las cifras la columna de un tercio de hoja lo cortaba. */
        <li key={row.name} className="flex flex-col gap-1">
          <span className="text-[12.5px] leading-snug text-brand-gray">{row.name}</span>
          <span className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="h-[6px] min-w-0 flex-1 overflow-hidden rounded-pill bg-fill"
            >
              <span
                className="block h-full rounded-pill bg-ink/70"
                style={{ width: `${(row.count / max) * 100}%` }}
              />
            </span>
            <span className="shrink-0 whitespace-nowrap text-right text-[12px] tabular-nums text-ink">
              <b className="font-heading font-semibold">{fmtInt(row.count)}</b>
              <span className="ml-1.5 text-faint">
                {total > 0 ? fmtPct((100 * row.count) / total) : ""}
              </span>
              {row.previous !== undefined && (
                <span className="ml-1.5 text-[11px] text-faint">antes {fmtInt(row.previous)}</span>
              )}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
