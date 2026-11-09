import type { CSSProperties, ReactNode } from "react";
import { Skeleton } from "../../../components/ui/Skeleton";
import { CARD_PAD, CHART_H, S } from "../styles";

/**
 * El tablero mientras llega su unica lectura.
 *
 * Calca las cinco bandas del tablero cargado con sus mismas tarjetas (`cx-card`,
 * radio 16, sombra de elevacion), la misma cabecera de tarjeta con su filete y
 * la silueta de lo que va dentro: las dos series de la tendencia, el semicirculo del plazo,
 * las barras de estados, la dona de temas, la tabla de cinco filas, los
 * canales y la lista de responsables. Al llegar los datos cada pieza se llena
 * en su sitio; la pantalla no cambia de forma.
 *
 * Ninguna cifra: un cero en un tablero es una afirmacion («no hay vencidos»),
 * no un «todavia no se».
 *
 * Las medidas salen de `KpiRow`, `primitives.tsx` (`Card`, `CardHead`) y de
 * cada panel. Si una de esas cambia, cambia aqui tambien.
 */

/** Riel de las graficas: el mismo `rail` que pintan los anillos y medidores. */
const RAIL = "#E7EAF0";
/** Filete interno de tarjeta (`hair2`). */
const HAIR2 = "1px solid var(--color-line-soft)";

const WIDE: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0,1.85fr) minmax(0,1fr)",
  gap: S.md,
  alignItems: "start",
};

const ROW: CSSProperties = { display: "flex", alignItems: "center" };

/* -------------------------------------------------------------------------- */
/*  Marco                                                                      */
/* -------------------------------------------------------------------------- */

/** `Card` de `primitives.tsx`: misma clase, mismo relleno. */
function SkCard({ children, bodyStyle }: { children: ReactNode; bodyStyle?: CSSProperties }) {
  return (
    <div className="cx-card" style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ padding: CARD_PAD, flex: 1, minHeight: 0, ...bodyStyle }}>{children}</div>
    </div>
  );
}

/** `CardHead`: titulo de 20 px de linea, filete inferior y lado derecho opcional. */
function SkHead({ title, right, delay = 0 }: { title: string; right?: ReactNode; delay?: number }) {
  return (
    <div
      style={{
        ...ROW,
        flexWrap: "wrap",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: "4px 12px",
        paddingBottom: 8,
        marginBottom: 12,
        borderBottom: HAIR2,
      }}
    >
      <span style={{ ...ROW, height: 20 }}>
        <Skeleton className={`h-3.5 ${title}`} delay={delay} />
      </span>
      {right && <span style={{ ...ROW, gap: 8, flexShrink: 0 }}>{right}</span>}
    </div>
  );
}

/** Pastilla de 32 px: buscador o selector de la cabecera. */
function ControlPill({ width, delay = 0 }: { width: number; delay?: number }) {
  return (
    <span
      style={{
        ...ROW,
        width,
        maxWidth: "100%",
        height: 32,
        gap: 8,
        padding: "0 12px",
        border: "1px solid var(--color-line)",
        borderRadius: 999,
      }}
    >
      <Skeleton className="h-2.5 w-2/3 !rounded-full" delay={delay} />
    </span>
  );
}

/** Punto o muestra de leyenda (7–8 px). */
function Dot({ size = 7, round = true }: { size?: number; round?: boolean }) {
  return (
    <span
      aria-hidden
      style={{ width: size, height: size, flexShrink: 0, borderRadius: round ? 99 : 2, background: RAIL }}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  1 — Cifras                                                                 */
/* -------------------------------------------------------------------------- */

function KpiTiles() {
  const labels = ["w-24", "w-20", "w-16", "w-20", "w-24"];
  return (
    <div
      className="cx-kpis"
      style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: S.md }}
    >
      {labels.map((label, i) => {
        const d = i * 60;
        return (
          <div key={i} className="cx-card" style={{ display: "flex" }}>
            {/* El filete de rol, en neutro: el color lo trae el dato. */}
            <span aria-hidden style={{ width: 3, flexShrink: 0, background: RAIL }} />
            <span
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 7,
                padding: "11px 13px",
                flex: 1,
                minWidth: 0,
              }}
            >
              <span style={{ ...ROW, gap: 8 }}>
                <Skeleton className="h-6 w-6 shrink-0 !rounded-[10px]" delay={d} />
                <Skeleton className={`h-2.5 ${label}`} delay={d + 20} />
              </span>
              <span style={{ ...ROW, height: 28 }}>
                <Skeleton className="h-6 w-10" delay={d + 40} />
              </span>
              <Skeleton className="h-1 w-full !rounded-full" delay={d + 60} />
              <span style={{ ...ROW, height: 15 }}>
                <Skeleton className="h-2.5 w-28 max-w-full" delay={d + 80} />
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  2 — Tendencia + plazo                                                      */
/* -------------------------------------------------------------------------- */

function TrendCard() {
  // `TrendChart`: lienzo de CHART_H.trend con insets L 30, R 14, T 26, B 26.
  const plotH = CHART_H.trend - 26 - 26;
  return (
    <SkCard>
      <SkHead title="w-40" right={<Skeleton className="h-2.5 w-24" delay={30} />} />
      {/* Franja de cifras: dos totales con su muestra de serie y el saldo. */}
      <div style={{ ...ROW, alignItems: "flex-start", gap: 28, marginBottom: 14, flexWrap: "wrap" }}>
        {["w-16", "w-16", "w-20"].map((label, i) => (
          <span key={i} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ ...ROW, height: 16 }}>
              <Skeleton className={`h-2.5 ${label}`} delay={i * 40} />
            </span>
            <span style={{ ...ROW, height: 19 }}>
              <Skeleton className="h-5 w-12" delay={i * 40 + 20} />
            </span>
          </span>
        ))}
      </div>
      <div style={{ height: CHART_H.trend, position: "relative" }}>
        {/* Rejilla: cinco lineas, con su marca de eje a la izquierda. */}
        {[0, 1, 2, 3, 4].map((line) => {
          const top = 26 + (plotH * line) / 4;
          return (
            <span key={line} aria-hidden>
              <span
                style={{ position: "absolute", left: 30, right: 14, top, borderTop: HAIR2 }}
              />
              <span style={{ position: "absolute", left: 10, top: top - 4, width: 12 }}>
                <Skeleton className="h-2 w-full" delay={line * 30} />
              </span>
            </span>
          );
        })}
        {/* Silueta de las dos series: trazos, no areas. */}
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ position: "absolute", left: 30, top: 26, height: plotH, width: "calc(100% - 44px)" }}
        >
          <polyline
            points="0,78 10,55 20,70 30,35 40,62 50,48 60,72 70,30 80,58 90,50 100,66"
            fill="none"
            stroke={RAIL}
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points="0,88 10,72 20,60 30,66 40,52 50,70 60,58 70,62 80,46 90,64 100,56"
            fill="none"
            stroke={RAIL}
            strokeWidth="2"
            strokeDasharray="5 4"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {/* Eje X: marcas a lo largo de la ventana. */}
        <span
          style={{
            position: "absolute",
            left: 30,
            right: 14,
            bottom: 6,
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          {[0, 1, 2, 3, 4].map((tick) => (
            <Skeleton key={tick} className="h-2 w-8" delay={tick * 40} />
          ))}
        </span>
      </div>
    </SkCard>
  );
}

function StageCard() {
  return (
    <SkCard>
      <SkHead title="w-44" right={<Skeleton className="h-2.5 w-12" delay={30} />} delay={60} />
      {/* Semicirculo de `StageGauge`: viewBox 240×132, radio 96, trazo 16. */}
      <div style={{ position: "relative", width: "100%", maxWidth: 260, margin: "4px auto 0" }}>
        <svg
          aria-hidden
          viewBox="0 0 240 132"
          style={{ display: "block", width: "100%" }}
          className="motion-safe:animate-pulse"
        >
          <path
            d="M 24 118 A 96 96 0 0 1 216 118"
            fill="none"
            stroke={RAIL}
            strokeWidth={16}
            strokeLinecap="round"
          />
        </svg>
        <span
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "48%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Skeleton className="h-7 w-20" delay={90} />
          <Skeleton className="h-2.5 w-28" delay={120} />
        </span>
      </div>
      <ul style={{ listStyle: "none", margin: "4px 0 0", padding: 0 }}>
        {["w-16", "w-20", "w-16", "w-20"].map((width, i) => (
          <li key={i} style={{ borderTop: i === 0 ? undefined : HAIR2 }}>
            <span style={{ ...ROW, justifyContent: "space-between", height: 27.6, padding: "0 5px" }}>
              <span style={{ ...ROW, gap: 7 }}>
                <Dot />
                <Skeleton className={`h-2.5 ${width}`} delay={i * 50} />
              </span>
              <span style={{ ...ROW, gap: 7 }}>
                <Skeleton className="h-2 w-[26px]" delay={i * 50 + 25} />
                <Skeleton className="h-2.5 w-6" delay={i * 50 + 50} />
              </span>
            </span>
          </li>
        ))}
      </ul>
      <span style={{ ...ROW, marginTop: 8, height: 15 }}>
        <Skeleton className="h-2.5 w-36" delay={220} />
      </span>
    </SkCard>
  );
}

/* -------------------------------------------------------------------------- */
/*  3 — Estados + temas                                                        */
/* -------------------------------------------------------------------------- */

function StatesCard() {
  const lengths = [88, 34, 20];
  return (
    <SkCard bodyStyle={{ display: "flex", flexDirection: "column" }}>
      <SkHead title="w-36" right={<Skeleton className="h-3 w-14" delay={30} />} />
      <ul style={{ listStyle: "none", margin: "2px 0 0", padding: 0 }}>
        {lengths.map((length, i) => (
          <li key={i} style={{ ...ROW, gap: 12, height: 31.6, padding: "0 6px" }}>
            <span style={{ width: "min(158px, 36%)", flexShrink: 0 }}>
              <Skeleton className="h-2.5 w-3/4" delay={i * 50} />
            </span>
            <span
              aria-hidden
              style={{ flex: 1, height: 10, borderRadius: 99, background: "var(--color-line-soft)", overflow: "hidden" }}
            >
              <span
                className="plf-skeleton"
                style={{ display: "block", height: "100%", width: `${length}%`, borderRadius: 99, background: RAIL }}
              />
            </span>
            <span style={{ width: 34, display: "flex", justifyContent: "flex-end" }}>
              <Skeleton className="h-2.5 w-5" delay={i * 50 + 50} />
            </span>
          </li>
        ))}
      </ul>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(118px, 1fr))",
          gap: 8,
          marginTop: "auto",
          paddingTop: 12,
        }}
      >
        {[0, 1, 2].map((panel) => (
          <div
            key={panel}
            className="cx-inset"
            style={{ display: "flex", flexDirection: "column", gap: 6, padding: "10px 12px" }}
          >
            <span style={{ ...ROW, gap: 6, height: 15.4 }}>
              <Dot size={8} round={false} />
              <Skeleton className="h-2.5 w-20" delay={panel * 60} />
            </span>
            <span style={{ ...ROW, gap: 6, height: 20 }}>
              <Skeleton className="h-5 w-8" delay={panel * 60 + 30} />
              <Skeleton className="h-2 w-6" delay={panel * 60 + 60} />
            </span>
          </div>
        ))}
      </div>
      <span style={{ ...ROW, marginTop: 8, height: 15.4 }}>
        <Skeleton className="h-2.5 w-56 max-w-full" delay={240} />
      </span>
    </SkCard>
  );
}

function TopicsCard() {
  /* Barras horizontales de `TicketByCategory`: por fila, rótulo con cifra
     arriba (12 px) y barra de 8 px debajo; ordenadas de mayor a menor. */
  const rows = [
    { name: "w-32", bar: 100 },
    { name: "w-28", bar: 74 },
    { name: "w-24", bar: 52 },
    { name: "w-24", bar: 38 },
    { name: "w-28", bar: 24 },
  ];
  return (
    <SkCard bodyStyle={{ display: "flex", flexDirection: "column" }}>
      <SkHead title="w-32" right={<Skeleton className="h-2.5 w-14" delay={60} />} delay={60} />
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 2 }}>
        {rows.map((row, i) => (
          <li key={i} style={{ display: "flex", flexDirection: "column", gap: 5, padding: "6px 6px 7px" }}>
            <span style={{ ...ROW, justifyContent: "space-between", height: 15.6 }}>
              <Skeleton className={`h-2.5 ${row.name}`} delay={i * 50} />
              <span style={{ ...ROW, gap: 8 }}>
                <Skeleton className="h-2 w-6" delay={i * 50 + 15} />
                <Skeleton className="h-2.5 w-7" delay={i * 50 + 25} />
              </span>
            </span>
            <span
              aria-hidden
              style={{ display: "block", height: 8, borderRadius: 99, background: "var(--color-line-soft)", overflow: "hidden" }}
            >
              <span
                className="plf-skeleton"
                style={{ display: "block", height: "100%", width: `${row.bar}%`, borderRadius: 99, background: RAIL }}
              />
            </span>
          </li>
        ))}
      </ul>
    </SkCard>
  );
}

/* -------------------------------------------------------------------------- */
/*  4 — Canales + responsables                                               */
/* -------------------------------------------------------------------------- */

function ChannelsCard() {
  const lengths = [100, 58, 46];
  return (
    <SkCard bodyStyle={{ display: "flex", flexDirection: "column" }}>
      <SkHead title="w-36" />
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {lengths.map((length, i) => (
          <li key={i} style={{ ...ROW, gap: 12, height: 29.6 + 5, padding: "0 6px" }}>
            <span style={{ width: 96, flexShrink: 0 }}>
              <Skeleton className="h-2.5 w-3/4" delay={i * 50} />
            </span>
            <span
              aria-hidden
              style={{ flex: 1, height: 10, borderRadius: 99, background: "var(--color-line-soft)", overflow: "hidden" }}
            >
              <span
                className="plf-skeleton"
                style={{ display: "block", height: "100%", width: `${length}%`, borderRadius: 99, background: RAIL }}
              />
            </span>
            <span style={{ width: 52, display: "flex", justifyContent: "flex-end" }}>
              <Skeleton className="h-2.5 w-10" delay={i * 50 + 25} />
            </span>
            <span style={{ width: 38, display: "flex", justifyContent: "flex-end" }}>
              <Skeleton className="h-2 w-6" delay={i * 50 + 50} />
            </span>
            <span style={{ width: 40, display: "flex", justifyContent: "flex-end" }}>
              <Skeleton className="h-2.5 w-5" delay={i * 50 + 75} />
            </span>
          </li>
        ))}
      </ul>
      <span style={{ ...ROW, marginTop: "auto", paddingTop: 12, height: 15.4 + 12 }}>
        <Skeleton className="h-2.5 w-52 max-w-full" delay={200} />
      </span>
    </SkCard>
  );
}

const AGENT_COLS = "minmax(0,1fr) 58px 52px 40px";

function AgentsCard({ rows = 6 }: { rows?: number }) {
  return (
    <SkCard>
      <SkHead title="w-44" right={<ControlPill width={172} delay={40} />} delay={60} />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: AGENT_COLS,
          gap: 8,
          padding: "0 5px 6px",
          height: 18,
          alignItems: "center",
        }}
      >
        <Skeleton className="h-2 w-20" />
        {[0, 1, 2].map((col) => (
          <span key={col} style={{ display: "flex", justifyContent: "flex-end" }}>
            <Skeleton className="h-2 w-9" delay={(col + 1) * 25} />
          </span>
        ))}
      </div>
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {Array.from({ length: rows }).map((_, row) => {
          const d = Math.min(row * 60, 300);
          return (
            <li
              key={row}
              style={{
                display: "grid",
                gridTemplateColumns: AGENT_COLS,
                gap: 8,
                alignItems: "center",
                height: 60,
                padding: "0 5px",
                borderTop: HAIR2,
              }}
            >
              <span style={{ ...ROW, gap: 9, minWidth: 0 }}>
                <Skeleton className="h-7 w-7 shrink-0 !rounded-full" delay={d} />
                <span style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
                  <Skeleton className="h-3 w-28 max-w-full" delay={d + 20} />
                  <span
                    aria-hidden
                    style={{ height: 3, margin: "6px 0 5px", borderRadius: 99, background: RAIL }}
                  />
                  <Skeleton className="h-2.5 w-20" delay={d + 40} />
                </span>
              </span>
              {[0, 1, 2].map((col) => (
                <span key={col} style={{ display: "flex", justifyContent: "flex-end" }}>
                  <Skeleton className="h-3 w-4" delay={d + 60 + col * 20} />
                </span>
              ))}
            </li>
          );
        })}
      </ul>
    </SkCard>
  );
}

/* -------------------------------------------------------------------------- */

/**
 * Solo el contenido de la zona de scroll: `CXDashboard` pone la cabecera y el
 * contenedor con el mismo relleno y la misma separacion entre bandas que usa
 * con datos.
 */
export function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Cargando el tablero de operaciones"
      style={{ display: "flex", flexDirection: "column", gap: S.xl }}
    >
      <KpiTiles />

      <div className="cx-pair" style={WIDE}>
        <TrendCard />
        <StageCard />
      </div>

      <div className="cx-pair" style={WIDE}>
        <StatesCard />
        <TopicsCard />
      </div>

      <div className="cx-pair" style={WIDE}>
        <ChannelsCard />
        <AgentsCard />
      </div>
    </div>
  );
}
