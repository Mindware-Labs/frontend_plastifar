import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { AVATAR, C, NUM, T, hueFor, n } from "../styles";

/**
 * El panel del tablero: la misma anatomía que las tarjetas de la ficha de un
 * ticket (cabecera tintada con icono y rótulo en versalita, cuerpo blanco).
 *
 * `hint` no ocupa alto: queda como texto para lectores de pantalla y como
 * `title` del rótulo, porque varios explican una acción.
 */
export function Panel({
  title,
  hint,
  icon: Icon,
  right,
  area,
  children,
}: {
  title: string;
  hint: string;
  icon: LucideIcon;
  right?: ReactNode;
  /** Posición del panel en la rejilla (`cx-area-*`). */
  area: string;
  children: ReactNode;
}) {
  return (
    <section className={`cx-panel plf-band cx-area-${area}`}>
      <div className="cx-panel-head">
        <Icon size={14} aria-hidden style={{ color: C.soft, flexShrink: 0 }} />
        <h2 className="cx-panel-title" title={hint}>
          {title}
        </h2>
        <p className="cx-sr">{hint}</p>
        {right && <div className="cx-panel-right">{right}</div>}
      </div>
      <div className="cx-panel-body">{children}</div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */

export function Avatar({ name, index, size = 26 }: { name: string; index: number; size?: number }) {
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("");
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: 99,
        background: AVATAR[index % AVATAR.length],
        color: C.card,
        display: "grid",
        placeItems: "center",
        /* El piso de 10 px manda sobre la proporción: por debajo «MS» y «M5» son el mismo dibujo. */
        fontSize: Math.max(10, Math.round(size * 0.42)),
        fontWeight: 700,
        letterSpacing: "-0.02em",
      }}
    >
      {initials}
    </span>
  );
}

/* -------------------------------------------------------------------------- */

/**
 * Variación contra el período anterior.
 *
 * El veredicto NO es la dirección aritmética: en «Abiertos», bajar es bueno. Eso
 * lo decide `invert`, y por eso la flecha y el color pueden discrepar.
 */
export function Delta({ value, invert = false }: { value: number; invert?: boolean }) {
  const rising = value >= 0;
  const meaningful = Math.abs(value) >= 1;
  const good = invert ? !rising : rising;
  const color = !meaningful ? C.soft : hueFor(good ? "cumplido" : "vencido").color;
  return (
    <span
      aria-label={`${rising ? "sube" : "baja"} ${n(Math.abs(value), 1)}% contra el período anterior`}
      style={{ ...T.caption, ...NUM, color, whiteSpace: "nowrap" }}
    >
      {rising ? "+" : "−"}
      {n(Math.abs(value), 1)}%
    </span>
  );
}
