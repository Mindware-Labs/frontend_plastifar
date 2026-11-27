import {
  AlarmClock,
  AlertTriangle,
  ListChecks,
  Clock,
  History,
  Inbox,
  PauseCircle,
  UserX,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import { useDashboard } from "../dashboardContext";
import { useApplyFilter, type DashboardFilter } from "../filters";
import { StatTile } from "../../../components/ui/StatTile";
import { useCountUp } from "../../../hooks/useCountUp";
import { C, hueFor, n, type Role } from "../styles";

/**
 * La fila de cifras.
 *
 * Cada una es la tarjeta de dato de las fichas (`StatTile`: rótulo en versalita,
 * indicador a la derecha y valor debajo), realzada para el tablero: lavado y
 * borde del tono del rol, cifra grande y, en el canto inferior, el medidor con
 * su proporción. El calificador dice contra qué se lee la cifra.
 */

interface Kpi {
  label: string;
  role: Role;
  icon: LucideIcon;
  /**
   * El numero SIN formatear. La tarjeta lo cuenta desde cero al montar y lo
   * formatea en cada fotograma, asi que necesita la magnitud, no el texto.
   */
  count: number;
  /** Calificador: contra qué se lee. */
  qualifier: string;
  /**
   * EL ACOMPAÑANTE. Un hecho del presente, al lado de la cifra.
   *
   * Aquí vivía «cuánto se movió contra ayer», y era imposible de sostener:
   * vencidos, por vencer, en espera y tareas vencidas son cantidades del INSTANTE
   * —se deducen comparando una fecha de compromiso contra el reloj— así que el
   * valor de ayer no está guardado en ninguna tabla y no se puede reconstruir.
   * Los cinco deltas que había eran literales escritos a mano.
   *
   * Lo que hay ahora sale de una consulta y además contesta algo más útil: no
   * «ayer estábamos mejor» sino DÓNDE ACTUAR. `null` cuando no hay nada que
   * señalar, y entonces no se pinta nada: una pastilla que dice «0» ocupa sitio
   * para no informar.
   */
  /** `warn`: pide atención pero aún no incumple; va en ámbar. El rojo queda
   *  para lo que ya está vencido. */
  hint: { icon: LucideIcon; text: string; urgent: boolean; warn?: boolean } | null;
  /** A qué lista lleva la tarjeta; sin él no es pulsable. */
  filter?: DashboardFilter;
  /**
   * Proporcion que dibuja el medidor, de 0 a 1, contra su propio total (los
   * vivos, o las tareas pendientes). La cifra dice cuantos; el medidor dice cuanto
   * pesan, que es lo que permite comparar las cinco tarjetas sin hacer cuentas.
   * `null` cuando no hay total contra el cual medir.
   */
  meter: number | null;
  /** Color del medidor; por defecto, el del rol. */
  meterRole?: Role;
}

function Acompanante({ kpi }: { kpi: Kpi }) {
  if (kpi.hint === null) return null;

  const hue = hueFor(kpi.hint.urgent ? (kpi.hint.warn ? "porVencer" : "vencido") : "cumplido");
  const Icon = kpi.hint.icon;

  return (
    <span
      className="cx-kpi-pill"
      style={{
        background: kpi.hint.urgent ? hue.tint : C.chip,
        color: kpi.hint.urgent ? hue.color : C.soft,
      }}
    >
      <Icon size={11} strokeWidth={2.5} aria-hidden />
      <span>{kpi.hint.text}</span>
    </span>
  );
}

/* -------------------------------------------------------------------------- */

function KpiCard({ kpi, index }: { kpi: Kpi; index: number }) {
  const applyFilter = useApplyFilter();
  // Las cinco arrancan juntas y tardan lo mismo: la velocidad de cada una dice su magnitud.
  const shown = useCountUp(kpi.count, { duration: 750, delay: index * 60 });
  const hue = hueFor(kpi.role);
  const Icon = kpi.icon;
  const { filter } = kpi;
  const meter = kpi.meter === null ? 0 : Math.min(Math.max(kpi.meter, 0), 1) * 100;

  return (
    <div className={`cx-kpi ${filter ? "cx-kpi-link" : ""}`} style={{ "--cx-tone": hue.mark, "--cx-tint": hue.tint } as CSSProperties}>
      <StatTile
        label={kpi.label}
        className="cx-kpi-tile"
        indicator={
          <span aria-hidden className="cx-kpi-icon" style={{ color: hue.color }}>
            <Icon size={13} strokeWidth={2.25} />
          </span>
        }
      >
        <div className="cx-kpi-figure">
          <span className="cx-kpi-value">{n(shown)}</span>
          <Acompanante kpi={kpi} />
        </div>
        <div className="cx-kpi-note" title={kpi.qualifier}>
          {kpi.qualifier}
        </div>
        <span aria-hidden className="cx-kpi-meter">
          <span
            className="cx-meter"
            style={{
              width: `${meter}%`,
              minWidth: meter > 0 ? 6 : 0,
              background: hueFor(kpi.meterRole ?? kpi.role).mark,
            }}
          />
        </span>
        {filter && (
          // El botón cubre la tarjeta entera: toda ella lleva a la lista que produjo la cifra.
          <button
            type="button"
            className="cx-kpi-hit"
            title={`Ver ${filter.label}`}
            aria-label={`${kpi.label}: ${n(kpi.count)}. ${kpi.hint ? `${kpi.hint.text}. ` : ""}${kpi.qualifier}. Ver ${filter.label}`}
            onClick={() => applyFilter(filter)}
          />
        )}
      </StatTile>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

export function KpiRow() {
  const { counts, tasks, attention } = useDashboard();

  /* `live` viene del SERVIDOR y no se recompone sumando tramos: «abierto» y
     «vencido» se solapan, así que la suma contaba dos veces el mismo ticket y
     todos estos porcentajes salían sobre un total inflado. */
  const live = counts.live;
  const pct = (v: number) => (live === 0 ? "—" : `${Math.round((v / live) * 100)}% de los vivos`);

  const kpis: Kpi[] = [
    {
      label: "Fuera de plazo",
      role: "vencido",
      icon: AlertTriangle,
      count: counts.overdue,
      qualifier: pct(counts.overdue),
      // Cuánto lleva esperando el peor caso. Diez vencidos de ayer y diez de
      // hace tres semanas son el mismo número y no son el mismo problema.
      hint:
        attention.oldestOverdueDays === null
          ? null
          : {
              icon: History,
              text: `${n(attention.oldestOverdueDays)} d el más viejo`,
              urgent: attention.oldestOverdueDays >= 1,
            },
      filter: { kind: "estado", value: "vencidos", label: "los tickets vencidos" },
      meter: live === 0 ? null : counts.overdue / live,
    },
    {
      label: "Por vencer",
      role: "porVencer",
      icon: Clock,
      count: counts.upcoming,
      qualifier: pct(counts.upcoming),
      // La emergencia dentro de la ventana de 24 h: lo que hay que tocar ya.
      hint:
        attention.dueWithin2h === 0
          ? null
          : { icon: AlarmClock, text: `${n(attention.dueWithin2h)} en 2 h`, urgent: true, warn: true },
      filter: { kind: "estado", value: "por-vencer", label: "los tickets por vencer" },
      meter: live === 0 ? null : counts.upcoming / live,
    },
    {
      label: "Abiertos",
      role: "abierto",
      icon: Inbox,
      count: counts.open,
      qualifier: pct(counts.open),
      // Trabajo que nadie tomó. No está atrasado todavía, y por eso no aparece
      // en ninguna otra cifra de esta fila.
      hint:
        attention.unassigned === 0
          ? null
          : { icon: UserX, text: `${n(attention.unassigned)} sin asignar`, urgent: true, warn: true },
      filter: { kind: "estado", value: "abiertos", label: "los tickets abiertos" },
      meter: live === 0 ? null : counts.open / live,
    },
    {
      label: "En espera",
      role: "espera",
      icon: PauseCircle,
      count: counts.waitingOnClient,
      qualifier: live === 0 ? "del cliente" : `del cliente · ${Math.round((counts.waitingOnClient / live) * 100)}% de los vivos`,
      // Esperar al cliente es normal; esperar una semana es una fuga. El reloj
      // se cuenta desde que entró en espera, no desde que se creó.
      hint:
        attention.waitingOver7Days === 0
          ? null
          : {
              icon: History,
              text: `${n(attention.waitingOver7Days)} > 7 días`,
              urgent: true,
              warn: true,
            },
      filter: { kind: "estado", value: "espera", label: "los tickets en espera del cliente" },
      meter: live === 0 ? null : counts.waitingOnClient / live,
    },
    {
      // Las de los tickets y las de la lista de tareas, juntas.
      label: "Tareas vencidas",
      role: "tareas",
      icon: ListChecks,
      count: tasks.overdue,
      qualifier:
        tasks.pending === 0
          ? "sin tareas pendientes"
          : `${Math.round((tasks.overdue / tasks.pending) * 100)}% de las pendientes`,
      hint:
        tasks.dueToday === 0
          ? null
          : { icon: AlarmClock, text: `${n(tasks.dueToday)} vencen hoy`, urgent: true, warn: true },
      meter: tasks.pending === 0 ? null : tasks.overdue / tasks.pending,
    },
  ];

  return (
    <div className="cx-kpis plf-band">
      {kpis.map((kpi, index) => (
        <KpiCard key={kpi.label} kpi={kpi} index={index} />
      ))}
    </div>
  );
}
