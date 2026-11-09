import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  ClipboardCheck,
  Clock,
  Inbox,
  RotateCcw,
  Timer,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { SummaryReport as Summary } from "../../../api/reports";
import { Board } from "../../dashboard/board";
import { BarList, Delta } from "./charts";
import {
  daysBetween,
  fmtDec,
  fmtHours,
  fmtInt,
  fmtPct,
  fmtRange,
  fmtStamp,
  pctChange,
  ppChange,
} from "./format";
import { buildTakeaways, title, type TakeawayTone } from "./takeaways";

/* ========================================================================== *
 *  El resumen del período para supervisión.
 *
 *  Una hoja que se lee de arriba abajo en el orden en que una jefa la cuenta
 *  en una reunión: qué pasó (la lectura), cuánto (las cifras contra el período
 *  anterior), cómo se movió (la tendencia), dónde y quién (repartos, colas,
 *  agentes, clientes), qué está ardiendo hoy (excepciones) y cómo va Calidad.
 *
 *  Es el mismo tablero de filetes del Dashboard —caja con filete, sin sombra,
 *  cabecera en versalitas— a densidad de documento, porque además se imprime:
 *  cada bloque es indivisible en papel (`break-inside: avoid`) y nada depende
 *  del puntero para leerse.
 * ========================================================================== */

export function SummaryReportView({ data }: { data: Summary }) {
  const takeaways = useMemo(() => buildTakeaways(data), [data]);
  const t = data.tickets;
  const sla = data.sla;
  const days = daysBetween(data.range.from, data.range.to);

  return (
    <article className="flex flex-col gap-4 print:gap-3" aria-label="Resumen del período">
      <PrintHeading data={data} />

      {/* 1. La lectura: lo que el informe dice en palabras. */}
      <Board
        title="Lectura del período"
        hint={`Sale de las cifras de abajo · ${fmtRange(data.range.from, data.range.to)} contra ${fmtRange(data.previousRange.from, data.previousRange.to)}`}
        className="report-block"
      >
        <ul className="grid grid-cols-1 gap-x-8 gap-y-3 lg:grid-cols-2 print:grid-cols-2">
          {takeaways.map((item) => (
            <li key={item.key} className="flex gap-2.5">
              <ToneMark tone={item.tone} />
              <p className="text-[13px] leading-snug text-brand-gray">
                <b className="font-semibold text-ink">{item.lead}</b> {item.detail}
              </p>
            </li>
          ))}
        </ul>
      </Board>

      {/* 2. Las cifras, contra el período anterior. */}
      <section aria-label="Indicadores del período" className="report-block">
        <dl className="grid grid-cols-2 overflow-hidden rounded-edge border border-line bg-white md:grid-cols-4 print:grid-cols-4">
          <Kpi
            icon={Inbox}
            label="Tickets recibidos"
            value={fmtInt(t.created)}
            delta={<Delta value={pctChange(t.created, t.previousCreated)} unit="%" neutral />}
            hint={`Antes ${fmtInt(t.previousCreated)} · ${fmtDec(t.created / days)} por día`}
          />
          <Kpi
            icon={CheckCircle2}
            label="Tickets resueltos"
            value={fmtInt(t.resolved)}
            delta={<Delta value={pctChange(t.resolved, t.previousResolved)} unit="%" />}
            hint={`Antes ${fmtInt(t.previousResolved)} · ${fmtInt(t.cancelled)} cancelados`}
          />
          <Kpi
            icon={Timer}
            label="1.ª respuesta en plazo"
            value={fmtPct(sla.firstResponse.compliance)}
            delta={
              <Delta
                value={ppChange(
                  sla.firstResponse.compliance,
                  sla.previous.firstResponse.compliance,
                )}
                unit="pp"
              />
            }
            hint={`Media ${fmtHours(sla.firstResponse.averageHours)} · ${fmtInt(sla.firstResponse.breached)} tarde`}
          />
          <Kpi
            icon={ClipboardCheck}
            label="Resolución en plazo"
            value={fmtPct(sla.resolution.compliance)}
            delta={
              <Delta
                value={ppChange(sla.resolution.compliance, sla.previous.resolution.compliance)}
                unit="pp"
              />
            }
            hint={`${fmtInt(sla.resolution.met)} a tiempo · ${fmtInt(sla.resolution.breached)} fuera`}
          />
          <Kpi
            icon={Clock}
            label="Tiempo medio de resolución"
            value={fmtHours(sla.resolution.averageHours)}
            delta={
              <Delta
                value={pctChange(
                  sla.resolution.averageHours ?? 0,
                  sla.previous.resolution.averageHours ?? 0,
                )}
                unit="%"
                invert
              />
            }
            hint={`Sin la espera del cliente (${fmtHours(sla.waitingHours)} en total)`}
          />
          <Kpi
            icon={RotateCcw}
            label="Reabiertos"
            value={fmtInt(t.reopened)}
            delta={<Delta value={pctChange(t.reopened, t.previousReopened)} unit="%" invert />}
            hint={
              t.created > 0
                ? `${fmtPct((100 * t.reopened) / t.created)} de lo recibido`
                : "Del período"
            }
          />
          <Kpi
            icon={CircleDot}
            label="Abiertos hoy"
            value={fmtInt(t.openNow)}
            hint={`${fmtInt(t.unassignedNow)} sin responsable · ${fmtInt(t.waitingNow)} esperando al cliente`}
            snapshot
          />
          <Kpi
            icon={AlertTriangle}
            label="Vencidos hoy"
            value={fmtInt(t.overdueNow)}
            tone={t.overdueNow > 0 ? "bad" : "good"}
            hint={
              t.openNow > 0
                ? `${fmtPct((100 * t.overdueNow) / t.openNow)} de la cola abierta`
                : "Cola vacía"
            }
            snapshot
          />
        </dl>
      </section>

      {/* 3. De qué trata lo que entra. */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 print:grid-cols-3 print:gap-3">
        <Board
          title="Por motivo"
          hint="Los ocho que más pesan · antes = período anterior"
          className="report-block"
        >
          <BarList rows={data.byTopic} total={t.created} />
        </Board>
        <Board title="Por canal de entrada" className="report-block">
          <BarList rows={data.byChannel} total={t.created} />
        </Board>
        <Board title="Por prioridad" className="report-block">
          <BarList rows={data.byPriority} total={t.created} />
        </Board>
      </div>

      {/* 4. Dónde se atasca y quién carga la cola. */}
      <Board
        title="Departamentos"
        hint="Cumplimiento de los creados en el período · abiertos y vencidos, hoy"
        className="report-block"
        bodyClassName="p-0"
      >
        <Ledger
          head={[
            "Departamento",
            "Tickets",
            "1.ª resp. en plazo",
            "Resol. en plazo",
            "T. medio",
            "Abiertos hoy",
            "Vencidos hoy",
          ]}
          numeric={[1, 2, 3, 4, 5, 6]}
          rows={data.byDepartment.map((d) => [
            title(d.name),
            fmtInt(d.tickets),
            fmtPct(d.firstResponseCompliance),
            <Rate key="r" value={d.resolutionCompliance} reference={sla.resolution.compliance} />,
            fmtHours(d.averageResolutionHours),
            fmtInt(d.openNow),
            <Count key="o" value={d.overdueNow} />,
          ])}
          empty="Ningún departamento recibió tickets en el período."
        />
      </Board>

      <Board
        title="Agentes"
        hint="Asignados en el período · cumplimiento comparado con el del total"
        className="report-block"
        bodyClassName="p-0"
      >
        <Ledger
          head={[
            "Agente",
            "Asignados",
            "Resueltos",
            "Resol. en plazo",
            "Fuera de plazo",
            "T. medio",
            "Abiertos hoy",
            "Vencidos hoy",
          ]}
          numeric={[1, 2, 3, 4, 5, 6, 7]}
          rows={data.byAgent.map((a) => [
            a.name,
            fmtInt(a.tickets),
            fmtInt(a.resolved),
            <Rate key="r" value={a.resolutionCompliance} reference={sla.resolution.compliance} />,
            fmtInt(a.resolutionBreached),
            fmtHours(a.averageResolutionHours),
            fmtInt(a.openNow),
            <Count key="o" value={a.overdueNow} />,
          ])}
          empty="Nadie tuvo tickets asignados en el período."
          foot={
            t.unassignedInPeriod > 0
              ? `${fmtInt(t.unassignedInPeriod)} tickets del período siguen sin responsable.`
              : undefined
          }
        />
      </Board>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 print:grid-cols-1 print:gap-3">
        <Board
          title="Clientes que más pesan"
          hint={`${fmtInt(t.activeClients)} clientes con tickets en el período`}
          className="report-block"
          bodyClassName="p-0"
        >
          <Ledger
            minWidth={0}
            head={["Cliente", "Tickets", "% del total", "Reclamaciones"]}
            numeric={[1, 2, 3]}
            rows={data.topClients.map((c) => [
              <Link
                key="c"
                to={`/clientes/${c.id}`}
                className="text-ink underline-offset-2 hover:underline focus-visible:underline"
              >
                {c.name}
              </Link>,
              fmtInt(c.tickets),
              fmtPct(c.share),
              fmtInt(c.claims),
            ])}
            empty="Ningún cliente abrió tickets en el período."
          />
        </Board>

        {/* 5. Excepciones: lo que hay que perseguir hoy. */}
        <Board
          title="Vencidos más antiguos"
          hint="Abiertos hoy, ordenados por cuánto llevan fuera de plazo"
          className="report-block"
          bodyClassName="p-0"
        >
          <Ledger
            minWidth={460}
            head={["Ticket", "Cliente", "Responsable", "Atraso"]}
            numeric={[3]}
            rows={data.oldestOverdue.map((o) => [
              <span key="n" className="flex min-w-0 flex-col">
                <Link
                  to={`/tickets/${o.id}`}
                  className="font-heading text-[12px] font-semibold text-ink underline-offset-2 hover:underline focus-visible:underline"
                >
                  {o.number}
                </Link>
                <span className="truncate text-[11px] text-faint" title={o.subject}>
                  {o.subject}
                </span>
              </span>,
              o.client ?? "—",
              o.agent ?? (
                <span key="a" className="text-brand-red-dark">
                  Sin responsable
                </span>
              ),
              <span key="h" className="font-medium text-brand-red-dark">
                {fmtHours(o.overdueHours)}
              </span>,
            ])}
            empty="Ningún ticket abierto está fuera de plazo."
          />
        </Board>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */

/** Encabezado que solo existe en papel: el informe impreso tiene que decir qué es sin la pantalla alrededor. */
function PrintHeading({ data }: { data: Summary }) {
  return (
    <header className="hidden items-end justify-between gap-6 border-b-2 border-ink pb-3 print:flex">
      <div className="flex flex-col gap-1">
        <img src="/brand/plastifar-logo.png" alt="Plastifar" className="h-7 w-auto self-start" />
        <h1 className="font-heading text-[20px] font-bold leading-tight tracking-[-0.02em] text-ink">
          Resumen del período
        </h1>
        <p className="text-[12px] text-brand-gray">
          {fmtRange(data.range.from, data.range.to)} · comparado con{" "}
          {fmtRange(data.previousRange.from, data.previousRange.to)}
        </p>
      </div>
      <p className="text-right text-[10.5px] leading-snug text-faint">
        Generado el {fmtStamp(data.generatedAt)}
        <br />
        Panel de operaciones · uso interno
      </p>
    </header>
  );
}

function ToneMark({ tone }: { tone: TakeawayTone }) {
  const map: Record<TakeawayTone, { icon: LucideIcon; className: string; label: string }> = {
    good: { icon: CheckCircle2, className: "text-brand-green", label: "Bien:" },
    bad: {
      icon: TriangleAlert,
      className: "text-brand-red-dark",
      label: "Atención:",
    },
    neutral: { icon: CircleDot, className: "text-faint", label: "Dato:" },
  };
  const { icon: Icon, className, label } = map[tone];
  return (
    <>
      <Icon aria-hidden className={`mt-[2px] h-4 w-4 shrink-0 ${className}`} />
      <span className="sr-only">{label}</span>
    </>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  delta,
  hint,
  tone,
  snapshot = false,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  delta?: ReactNode;
  hint: string;
  tone?: "good" | "bad";
  /** Cifra del momento, no del período: se marca para que nadie la compare. */
  snapshot?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2 border-b border-r border-line-soft px-4 py-3.5 print:px-3 print:py-2.5">
      <dt className="flex min-w-0 items-center gap-1.5">
        <Icon aria-hidden className="h-[13px] w-[13px] shrink-0 text-faint" />
        <span className="font-heading text-[10px] font-semibold uppercase leading-tight tracking-[0.08em] text-faint">
          {label}
        </span>
        {snapshot && (
          <span className="ml-auto shrink-0 rounded-pill bg-fill px-1.5 text-[9.5px] font-medium text-subtle">
            hoy
          </span>
        )}
      </dt>
      <dd className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span
          className={`font-heading text-[26px] font-bold leading-none tracking-[-0.03em] tabular-nums print:text-[21px] ${
            tone === "bad"
              ? "text-brand-red-dark"
              : tone === "good"
                ? "text-brand-green"
                : "text-ink"
          }`}
        >
          {value}
        </span>
        {delta}
      </dd>
      <p className="text-[11.5px] leading-tight text-faint">{hint}</p>
    </div>
  );
}

/** Tasa coloreada contra la del total: verde o rojo solo si se separa 5 pp; la cifra siempre escrita. */
function Rate({ value, reference }: { value: number | null; reference: number | null }) {
  if (value === null) return <span className="text-faint">—</span>;
  const diff = reference === null ? 0 : value - reference;
  const tone =
    diff <= -5
      ? "text-brand-red-dark font-semibold"
      : diff >= 5
        ? "text-brand-green font-medium"
        : "text-ink";
  return <span className={tone}>{fmtPct(value)}</span>;
}

function Count({ value }: { value: number }) {
  return (
    <span className={value > 0 ? "font-semibold text-brand-red-dark" : "text-faint"}>
      {fmtInt(value)}
    </span>
  );
}

/** Tabla de filetes del informe: densa, sin tarjeta, con números alineados a la derecha. */
function Ledger({
  head,
  rows,
  numeric = [],
  empty,
  foot,
  minWidth = 520,
}: {
  minWidth?: number;
  head: string[];
  rows: ReactNode[][];
  numeric?: number[];
  empty?: string;
  foot?: string;
}) {
  if (rows.length === 0) {
    return (
      <p className="px-4 py-6 text-center text-[12.5px] text-faint">{empty ?? "Sin datos."}</p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left print:!min-w-0" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-line">
            {head.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={`whitespace-nowrap px-4 print:whitespace-normal py-2 font-heading text-[10px] font-semibold uppercase tracking-[0.06em] text-faint print:px-2.5 ${
                  numeric.includes(i) ? "text-right" : ""
                }`}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b border-line-soft last:border-b-0">
              {row.map((cell, i) => (
                <td
                  key={i}
                  className={`px-4 py-2 align-middle text-[12.5px] text-brand-gray print:px-2.5 print:py-1.5 print:text-[11px] ${
                    numeric.includes(i) ? "text-right tabular-nums" : "max-w-[260px]"
                  } ${i === 0 ? "text-ink" : ""}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {foot && (
        <p className="border-t border-line-soft px-4 py-2 text-[11.5px] text-faint">{foot}</p>
      )}
    </div>
  );
}

/** Esqueleto con la misma repartición que el informe: al llegar, las cajas se llenan sin saltar. */
export function SummarySkeleton() {
  const box = "plf-skeleton rounded-edge border border-line bg-fill";
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <div className={`h-[132px] ${box}`} />
      <div className={`h-[196px] ${box}`} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className={`h-[220px] ${box}`} />
        <div className={`h-[220px] ${box}`} />
        <div className={`h-[220px] ${box}`} />
      </div>
    </div>
  );
}
