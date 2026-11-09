import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { DashboardTrendPoint } from "../../../api/dashboard";
import { C, CHART_H, FLOW, FONT, NUM, SVG_TEXT, T, n } from "../styles";

/**
 * Entrados contra resueltos: dos lineas, una continua y una punteada.
 *
 * ------------------------------------------------------------------
 * POR QUE LINEAS Y NO BARRAS NI PANELES SEPARADOS
 * ------------------------------------------------------------------
 * La ventana es fija en 30 dias. A 1366 px la tarjeta deja unos 21 px por dia;
 * en un telefono, menos de 9. Con barras agrupadas eso son sesenta rectangulos
 * de 3 a 8 px: en el telefono ya no se distingue una barra de la otra. Con dos
 * paneles apilados cada serie tiene la mitad del alto —con valores chicos y
 * enteros, la mitad de la resolucion— y el cruce entre las dos, que es lo que
 * se viene a leer («¿entra mas de lo que sale?»), obliga a saltar con la vista
 * de un panel al otro. Dos lineas en una sola escala lo muestran en el sitio.
 *
 * ------------------------------------------------------------------
 * CUANDO LAS LINEAS SE PISAN
 * ------------------------------------------------------------------
 * Con conteos chicos es lo normal: muchos dias entran y salen lo mismo. Los
 * valores NO se desplazan para separarlas —eso seria dibujar un dato que no
 * existe—; lo que cambia es el trazo y el color:
 *
 *  - Entrados: azul, continuo.
 *  - Resueltos: verde, punteado, dibujado ENCIMA.
 *
 * El punteado sobre el continuo deja ver el azul por los huecos: un tramo en
 * que coinciden se lee como las dos series, no como una sola.
 *
 * ------------------------------------------------------------------
 * MARCADORES SOLO EN EL DIA ACTIVO
 * ------------------------------------------------------------------
 * Un marcador en cada uno de los treinta dias, por dos series, saturaba la
 * grafica. Los dias se señalan al pedirlos: con el cursor o las flechas, una
 * guia vertical marca el dia y sobre cada linea se enciende su marcador
 * —punto lleno para entrados, rombo hueco para resueltos—. El rombo es mas
 * grande y hueco, asi que si coinciden se ve el punto azul dentro del rombo.
 *
 * ------------------------------------------------------------------
 * SIN SUAVIZADO Y SIN RELLENO
 * ------------------------------------------------------------------
 * El tramo entre dos dias es solo union: una recta no sugiere valores
 * intermedios que nadie midio, y la curva no puede pasar por debajo de cero.
 * Los lavados de area se quitaron: con dos series superpuestas sumaban ruido y
 * no informacion.
 */

/* -------------------------------------------------------------------------- */
/*  Fechas                                                                     */
/* -------------------------------------------------------------------------- */

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESES_LARGOS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

/** `yyyy-MM-dd` sin pasar por la zona horaria del navegador: es un dia, no un instante. */
function partes(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return { y, m, d, semana: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
}
const corta = (date: string) => {
  const { m, d } = partes(date);
  return `${d} ${MESES[m - 1]}`;
};
const conDia = (date: string) => `${DIAS[partes(date).semana]} ${corta(date)}`;
const larga = (date: string) => {
  const { m, d } = partes(date);
  return `${d} de ${MESES_LARGOS[m - 1]}`;
};

/** Diferencia con signo tipografico: el guion no es un menos. */
const conSigno = (v: number) => (v > 0 ? `+${n(v)}` : v < 0 ? `−${n(-v)}` : "0");

/* -------------------------------------------------------------------------- */
/*  Escalas                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Eje Y en enteros.
 *
 * Se cuentan tickets: un «2,5» en el eje no corresponde a nada. El paso sale de
 * 1-2-5 y nunca baja de 1. El tope minimo es 4 —una ventana con picos de 1 o 2
 * no debe estirar ese 1 hasta el techo y parecer una avalancha.
 */
function ejeY(pico: number): { max: number; paso: number } {
  if (pico <= 4) return { max: 4, paso: 1 };
  const bruto = pico / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(bruto)));
  const paso = Math.max(1, ([1, 2, 5, 10].find((f) => f * mag >= bruto) ?? 10) * mag);
  return { max: Math.ceil(pico / paso) * paso, paso };
}

/**
 * Marcas del eje X segun el ancho real.
 *
 * El paso es el menor de la lista que deja al menos `GAP` pixeles entre
 * rotulos, y se cuenta HACIA ATRAS desde el ultimo dia: hoy siempre lleva
 * fecha, y con paso 7 todas las marcas caen en el mismo dia de la semana.
 */
const GAP = 54;
function marcasX(count: number, dx: number): number[] {
  if (count === 0) return [];
  if (count === 1) return [0];
  const paso = [1, 2, 3, 5, 7, 10, 14, 15].find((p) => p * dx >= GAP) ?? Math.ceil(count / 2);
  const out: number[] = [];
  for (let i = count - 1; i >= 0; i -= paso) out.unshift(i);
  return out;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/* -------------------------------------------------------------------------- */
/*  Glifos de serie — los mismos en la grafica y en la leyenda                 */
/* -------------------------------------------------------------------------- */

const DASH = "5 4";

function rombo(x: number, y: number, r: number) {
  return `M ${x} ${y - r} L ${x + r} ${y} L ${x} ${y + r} L ${x - r} ${y} Z`;
}

/**
 * Muestra de la serie: su trazo, igual que en la grafica —la identidad no vive
 * solo en el color—. En el tooltip lleva ademas el marcador del dia activo.
 */
export function SeriesGlyph({
  serie,
  marker = false,
}: {
  serie: "entered" | "closed";
  marker?: boolean;
}) {
  const color = FLOW[serie];
  return (
    <svg width="24" height="12" viewBox="0 0 24 12" aria-hidden style={{ flexShrink: 0 }}>
      <line
        x1="1"
        x2="23"
        y1="6"
        y2="6"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray={serie === "closed" ? "4 3" : undefined}
      />
      {!marker ? null : serie === "entered" ? (
        <circle cx="12" cy="6" r="3.25" fill={color} stroke={C.card} strokeWidth="1.25" />
      ) : (
        <path d={rombo(12, 6, 4.5)} fill={C.card} stroke={color} strokeWidth="1.6" />
      )}
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  La grafica                                                                 */
/* -------------------------------------------------------------------------- */

const TIP_W = 176;


export function TrendChart({
  points,
  average,
}: {
  points: DashboardTrendPoint[];
  /** Promedio diario de entrada sobre la ventana completa. */
  average: number;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  /* El lienzo mide lo que mide la tarjeta: el texto conserva su tamaño y lo
     que se estira es el trazo. Se mide antes de pintar para que el primer
     cuadro ya traiga las marcas del eje correctas para ese ancho. */
  const [width, setWidth] = useState(640);
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    setWidth(Math.round(box.getBoundingClientRect().width) || 640);
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      if (next > 0) setWidth(next);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const [active, setActive] = useState<number | null>(null);
  // useId trae «:»; dentro de url(#…) algunos navegadores no lo resuelven.
  const gradId = `cx-trend${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  const count = points.length;
  const W = width;
  const H = W < 560 ? CHART_H.trendNarrow : CHART_H.trend;
  const L = 30;
  const R = 14;
  /* Arriba hay sitio para el rotulo del promedio: rotulado sobre su propia
     linea chocaba con las series en cuanto pasaban por esa altura. */
  const TOP = 26;
  const B = 26;
  const plotW = W - L - R;
  const plotH = H - TOP - B;
  const baseline = TOP + plotH;

  const pico = Math.max(0, ...points.map((p) => Math.max(p.opened, p.closed)));
  const { max, paso } = ejeY(pico);
  const yTicks: number[] = [];
  for (let v = 0; v <= max; v += paso) yTicks.push(v);

  const dx = count > 1 ? plotW / (count - 1) : plotW;
  const xFor = (i: number) => (count <= 1 ? L + plotW / 2 : L + i * dx);
  const yFor = (v: number) => baseline - (v / max) * plotH;

  /* Marcadores del dia activo. El punto cabe DENTRO del rombo (radio inscrito
     = r / √2): es lo que deja leer un dia en que las dos series coinciden. */
  const rRombo = 6;
  const rPunto = 3.5;

  const linea = (key: "opened" | "closed") =>
    points.map((p, i) => `${i === 0 ? "M" : "L"} ${xFor(i)} ${yFor(p[key])}`).join(" ");

  /* Sombra bajo cada serie: la misma linea cerrada contra la base. */
  const area = (key: "opened" | "closed") =>
    count > 1 ? `${linea(key)} L ${xFor(count - 1)} ${baseline} L ${xFor(0)} ${baseline} Z` : "";

  const xMarcas = marcasX(count, dx);

  function indexAt(event: PointerEvent<SVGRectElement>) {
    const box = boxRef.current;
    if (!box || count === 0) return null;
    if (count === 1) return 0;
    const x = event.clientX - box.getBoundingClientRect().left;
    return clamp(Math.round((x - L) / dx), 0, count - 1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (count === 0) return;
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
    if (event.key in step) {
      event.preventDefault();
      setActive((c) => clamp((c ?? count - 1) + step[event.key], 0, count - 1));
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setActive(event.key === "Home" ? 0 : count - 1);
    } else if (event.key === "Escape") {
      setActive(null);
    }
  }

  if (count === 0) {
    return (
      <div
        style={{
          height: CHART_H.trend,
          display: "grid",
          placeItems: "center",
          ...T.caption,
          color: C.soft,
        }}
      >
        No hay días en la ventana todavía.
      </div>
    );
  }

  /* Ancla del tooltip mientras esta oculto: su primera aparicion no viene
     volando desde una esquina. */
  const shown = active ?? count - 1;
  const punto = points[shown];
  const diff = punto.opened - punto.closed;
  const ax = xFor(shown);
  const tipLeft = ax + 14 + TIP_W > W ? Math.max(0, ax - 14 - TIP_W) : ax + 14;

  const totalIn = points.reduce((a, p) => a + p.opened, 0);
  const totalOut = points.reduce((a, p) => a + p.closed, 0);

  return (
    <div
      ref={boxRef}
      className="cx-chart"
      role="group"
      aria-roledescription="gráfica"
      aria-label={`Entrados y resueltos por día, ${count} días: ${totalIn} entrados y ${totalOut} resueltos. Usa las flechas izquierda y derecha para recorrer los días.`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onFocus={() => setActive((c) => c ?? count - 1)}
      onBlur={() => setActive(null)}
      style={{ position: "relative", outline: "none" }}
    >
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} aria-hidden style={{ display: "block" }}>
        {/* Rejilla: solo horizontal y muy tenue. La base, un paso mas firme. */}
        {yTicks.map((t) => (
          <g key={t}>
            <line
              x1={L}
              x2={W - R}
              y1={yFor(t)}
              y2={yFor(t)}
              stroke={t === 0 ? C.hair : C.hair2}
              strokeWidth="1"
            />
            <text
              x={L - 8}
              y={yFor(t) + 3.5}
              textAnchor="end"
              fontSize={SVG_TEXT.axis}
              fill={C.soft}
              fontFamily={FONT}
              style={NUM}
            >
              {t}
            </text>
          </g>
        ))}

        {/* Guia del dia activo, detras de las series. */}
        <line
          x1={ax}
          x2={ax}
          y1={TOP - 4}
          y2={baseline}
          stroke={C.hairHover}
          strokeWidth="1"
          style={{ opacity: active === null ? 0 : 1, transition: "opacity 140ms ease-out" }}
        />

        {/* Promedio diario de entrada: una linea discreta a traves del lienzo y
            su rotulo arriba (en HTML, mas abajo), fuera del camino de las series. */}
        {average > 0 && (
          <g>
            <line
              x1={L}
              x2={W - R}
              y1={yFor(average)}
              y2={yFor(average)}
              stroke={C.faintMark}
              strokeWidth="1"
              strokeDasharray="2 4"
            />
          </g>
        )}

        <g className="cx-reveal">
          {/* Sombra suave: degradado que se apaga hacia la base. Opacidad baja a
              proposito; donde las dos se cruzan no debe formarse una mancha. */}
          <defs>
            {(["entered", "closed"] as const).map((serie) => (
              <linearGradient key={serie} id={`${gradId}-${serie}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={FLOW[serie]} stopOpacity={serie === "entered" ? 0.14 : 0.1} />
                <stop offset="100%" stopColor={FLOW[serie]} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          <path d={area("opened")} fill={`url(#${gradId}-entered)`} stroke="none" />
          <path d={area("closed")} fill={`url(#${gradId}-closed)`} stroke="none" />
          {/* Continua primero; la punteada encima deja ver el azul por los huecos. */}
          <path
            d={linea("opened")}
            fill="none"
            stroke={FLOW.entered}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d={linea("closed")}
            fill="none"
            stroke={FLOW.closed}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeDasharray={DASH}
          />
          {/* Un solo dia: sin vecinos no hay tramo que trazar y el dato
              quedaria invisible. Solo en ese caso hay marcador en reposo. */}
          {count === 1 && (
            <>
              <circle cx={ax} cy={yFor(punto.opened)} r={rPunto} fill={FLOW.entered} />
              <path
                d={rombo(ax, yFor(punto.closed), rRombo)}
                fill="none"
                stroke={FLOW.closed}
                strokeWidth="1.75"
              />
            </>
          )}
        </g>

        {/* Marcadores del dia activo: solo ahi, nunca en reposo. */}
        <g style={{ opacity: active === null ? 0 : 1, transition: "opacity 140ms ease-out" }}>
          <circle
            cx={ax}
            cy={yFor(punto.opened)}
            r={rPunto}
            fill={FLOW.entered}
            stroke={C.card}
            strokeWidth="1.5"
          />
          <path
            d={rombo(ax, yFor(punto.closed), rRombo)}
            fill="none"
            stroke={FLOW.closed}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </g>

        {xMarcas.map((i) => (
          <text
            key={points[i].date}
            x={xFor(i)}
            y={H - 8}
            textAnchor={count > 1 && i === count - 1 ? "end" : i === 0 && count > 1 ? "start" : "middle"}
            fontSize={SVG_TEXT.axis}
            fill={i === active ? C.ink : C.soft}
            fontFamily={FONT}
          >
            {corta(points[i].date)}
          </text>
        ))}

        <rect
          x={L - Math.min(dx / 2, 12)}
          y={TOP - 4}
          width={plotW + Math.min(dx, 24)}
          height={plotH + 4}
          fill="transparent"
          style={{ cursor: "crosshair", touchAction: "pan-y" }}
          onPointerMove={(e) => setActive(indexAt(e))}
          onPointerDown={(e) => setActive(indexAt(e))}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setActive(null);
          }}
        />
      </svg>

      {average > 0 && (
        <div
          aria-hidden
          style={{
            position: "absolute",
            top: 0,
            right: R,
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: SVG_TEXT.axis,
            lineHeight: "14px",
            color: C.soft,
            fontFamily: FONT,
            ...NUM,
          }}
        >
          <svg width="16" height="2" aria-hidden>
            <line x1="0" x2="16" y1="1" y2="1" stroke={C.faintMark} strokeWidth="1.5" strokeDasharray="2 3" />
          </svg>
          Promedio de entrada: {n(average, 1)}/día
        </div>
      )}

      {/* Tooltip en HTML: el texto se compone solo y no hay que medirlo. */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          top: TOP,
          left: 0,
          width: TIP_W,
          transform: `translateX(${tipLeft}px)`,
          opacity: active === null ? 0 : 1,
          pointerEvents: "none",
          transition: "transform 180ms cubic-bezier(0.16, 1, 0.3, 1), opacity 140ms ease-out",
          background: C.card,
          border: `1px solid ${C.hair}`,
          borderRadius: 10,
          boxShadow: "0 6px 18px -6px rgba(35,35,43,0.16)",
          padding: "9px 11px 8px",
          fontFamily: FONT,
        }}
      >
        <div style={{ ...T.caption, color: C.soft, marginBottom: 6 }}>{conDia(punto.date)}</div>
        <TipRow glyph={<SeriesGlyph serie="entered" marker />} label="Entrados" value={n(punto.opened)} />
        <TipRow glyph={<SeriesGlyph serie="closed" marker />} label="Resueltos" value={n(punto.closed)} />
        <div style={{ borderTop: `1px solid ${C.hair2}`, margin: "6px 0 5px" }} />
        <TipRow
          label="Diferencia"
          value={conSigno(diff)}
          note={diff > 0 ? "entró más" : diff < 0 ? "resolvió más" : "a la par"}
        />
      </div>

      {/* Lo que oye un lector de pantalla al recorrer con las flechas. */}
      <p className="cx-sr" aria-live="polite">
        {active === null
          ? ""
          : `${larga(punto.date)}: ${punto.opened} entrados, ${punto.closed} resueltos, diferencia ${conSigno(diff)}.`}
      </p>

      {/* La tabla completa, para quien no ve la grafica. */}
      <table className="cx-sr">
        <caption>Entrados y resueltos por día</caption>
        <thead>
          <tr>
            <th scope="col">Día</th>
            <th scope="col">Entrados</th>
            <th scope="col">Resueltos</th>
            <th scope="col">Diferencia</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.date}>
              <th scope="row">{larga(p.date)}</th>
              <td>{p.opened}</td>
              <td>{p.closed}</td>
              <td>{conSigno(p.opened - p.closed)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TipRow({
  glyph,
  label,
  value,
  note,
}: {
  glyph?: ReactNode;
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7, minHeight: 18 }}>
      {glyph}
      <span style={{ ...T.caption, color: C.body }}>{label}</span>
      {note && <span style={{ ...T.caption, color: C.soft }}>· {note}</span>}
      <span style={{ ...T.label, ...NUM, fontWeight: 600, color: C.ink, marginLeft: "auto" }}>
        {value}
      </span>
    </div>
  );
}
