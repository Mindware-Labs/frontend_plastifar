import type { SummaryReport } from "../../../api/reports";
import { fmtDec, fmtInt, fmtPct, pctChange, ppChange, signed } from "./format";

/**
 * La lectura del período: cinco o seis frases que una supervisora puede repetir
 * en una reunión sin abrir una tabla.
 *
 * REGLA ÚNICA: cada frase sale de una cifra de la respuesta y la cita. Nada se
 * estima, nada se redondea a «casi», no hay metas inventadas. Donde la regla
 * necesita un umbral, el umbral es otra cifra del mismo informe (el total del
 * período), nunca un objetivo que nadie fijó. Si un dato no alcanza para decir
 * algo honesto —base anterior demasiado chica, cohorte vacía— la frase no se dice.
 */

export type TakeawayTone = "good" | "bad" | "neutral";

export interface Takeaway {
  /** Clave estable para React y para las pruebas. */
  key: string;
  tone: TakeawayTone;
  /** La afirmación, en negrita. */
  lead: string;
  /** El dato que la respalda. */
  detail: string;
}

/** Un grupo pesa poco si no llega a esto: su porcentaje se mueve con un solo ticket. */
const MIN_GROUP = 5;

export function buildTakeaways(data: SummaryReport): Takeaway[] {
  const out: Takeaway[] = [];
  const t = data.tickets;
  const res = data.sla.resolution;
  const prevRes = data.sla.previous.resolution;

  if (t.created === 0) {
    out.push({
      key: "empty",
      tone: "neutral",
      lead: "No entró ningún ticket en el período.",
      detail: `La cola actual tiene ${fmtInt(t.openNow)} abiertos, ${fmtInt(t.overdueNow)} de ellos vencidos.`,
    });
    return out;
  }

  // 1. Volumen contra el período anterior.
  const volume = pctChange(t.created, t.previousCreated);
  out.push({
    key: "volume",
    tone: "neutral",
    lead:
      volume === null
        ? `Entraron ${fmtInt(t.created)} tickets.`
        : `Entraron ${fmtInt(t.created)} tickets, ${signed(volume, "%")} frente al período anterior.`,
    detail:
      volume === null
        ? `El período anterior tiene ${fmtInt(t.previousCreated)}: no hay base para comparar en porcentaje. Se resolvieron ${fmtInt(t.resolved)}.`
        : `Antes fueron ${fmtInt(t.previousCreated)}. En el período se resolvieron ${fmtInt(t.resolved)} (antes ${fmtInt(t.previousResolved)}).`,
  });

  // 2. Cumplimiento de resolución.
  if (res.compliance !== null) {
    const pp = ppChange(res.compliance, prevRes.compliance);
    out.push({
      key: "sla",
      tone: pp === null ? "neutral" : pp >= 0 ? "good" : "bad",
      lead:
        pp === null
          ? `El ${fmtPct(res.compliance)} se resolvió dentro del plazo.`
          : `El ${fmtPct(res.compliance)} se resolvió dentro del plazo, ${signed(pp, "pp")} contra el período anterior.`,
      detail: `${fmtInt(res.met)} a tiempo y ${fmtInt(res.breached)} fuera de plazo${
        res.pending > 0 ? `; ${fmtInt(res.pending)} siguen corriendo` : ""
      }.`,
    });
  }

  // 3. La cola de hoy y su peor caso.
  if (t.openNow > 0) {
    const oldest = data.oldestOverdue[0];
    out.push({
      key: "queue",
      tone: t.overdueNow > 0 ? "bad" : "good",
      lead:
        t.overdueNow > 0
          ? `Hoy hay ${fmtInt(t.overdueNow)} tickets vencidos de ${fmtInt(t.openNow)} abiertos.`
          : `Los ${fmtInt(t.openNow)} tickets abiertos están dentro de plazo.`,
      detail: oldest
        ? `El más atrasado es ${oldest.number}${oldest.client ? ` (${oldest.client})` : ""}, ${fmtDec(oldest.overdueHours / 24)} días fuera de plazo${
            oldest.agent ? `, a cargo de ${oldest.agent}` : ", sin responsable"
          }.`
        : `${fmtInt(t.unassignedNow)} sin responsable y ${fmtInt(t.waitingNow)} esperando al cliente.`,
    });
  }

  // 4. El departamento más rezagado, solo si se separa del total.
  if (res.compliance !== null) {
    const laggard = data.byDepartment
      .filter((d) => d.tickets >= MIN_GROUP && d.resolutionCompliance !== null)
      .sort((a, b) => (a.resolutionCompliance ?? 0) - (b.resolutionCompliance ?? 0))[0];
    if (laggard && laggard.resolutionCompliance! <= res.compliance - 5) {
      out.push({
        key: "department",
        tone: "bad",
        lead: `${title(laggard.name)} es la cola más rezagada.`,
        detail: `Resuelve a tiempo el ${fmtPct(laggard.resolutionCompliance)} de ${fmtInt(laggard.tickets)} tickets, frente al ${fmtPct(res.compliance)} del total; hoy tiene ${fmtInt(laggard.overdueNow)} vencidos.`,
      });
    }
  }

  // 5. El motivo que más creció, con base suficiente para que el cambio signifique algo.
  const grower = data.byTopic
    .map((topic) => ({ topic, change: pctChange(topic.count, topic.previous) }))
    .filter((x) => x.change !== null && x.change >= 30 && x.topic.count - x.topic.previous >= 3)
    .sort((a, b) => b.topic.count - b.topic.previous - (a.topic.count - a.topic.previous))[0];
  if (grower) {
    out.push({
      key: "topic",
      tone: "bad",
      lead: `«${grower.topic.name}» creció ${signed(grower.change!, "%")}.`,
      detail: `Pasó de ${fmtInt(grower.topic.previous)} a ${fmtInt(grower.topic.count)} tickets; es el motivo que más sumó en el período.`,
    });
  }

  // 6. Concentración en un cliente.
  const top = data.topClients[0];
  if (top && top.share >= 15 && top.tickets >= MIN_GROUP) {
    out.push({
      key: "client",
      tone: "neutral",
      lead: `${top.name} concentra el ${fmtPct(top.share)} del volumen.`,
      detail: `${fmtInt(top.tickets)} tickets${top.claims > 0 ? ` y ${fmtInt(top.claims)} reclamaciones` : ""} en el período.`,
    });
  }

  // 7. Calidad: HCA vencidas manda; si no hay, el balance de apertura y cierre.
  const hca = data.quality.hca;
  if (hca.overdueNow > 0) {
    out.push({
      key: "hca",
      tone: "bad",
      lead: `${fmtInt(hca.overdueNow)} HCA siguen abiertas pasada su fecha comprometida.`,
      detail: `En el período se abrieron ${fmtInt(hca.opened)} y se cerraron ${fmtInt(hca.closed)}${
        hca.averageClosureDays !== null
          ? `, con un cierre medio de ${fmtDec(hca.averageClosureDays)} días`
          : ""
      }.`,
    });
  } else if (hca.opened + hca.closed > 0) {
    out.push({
      key: "hca",
      tone: hca.closed >= hca.opened ? "good" : "neutral",
      lead: `Calidad abrió ${fmtInt(hca.opened)} HCA y cerró ${fmtInt(hca.closed)}.`,
      detail: "Ninguna HCA abierta está pasada de su fecha comprometida.",
    });
  }

  if (data.quality.discrepancies.withSecurityFinding > 0) {
    const n = data.quality.discrepancies.withSecurityFinding;
    out.push({
      key: "security",
      tone: "bad",
      lead: `${fmtInt(n)} ${n === 1 ? "investigación de carga tuvo" : "investigaciones de carga tuvieron"} hallazgo de seguridad.`,
      detail: `De ${fmtInt(data.quality.discrepancies.created)} discrepancias abiertas en el período.`,
    });
  }

  return out.slice(0, 7);
}

/** «ALMACEN» → «Almacen»: los nombres de departamento llegan en mayúsculas de la fuente. */
export function title(name: string): string {
  if (name !== name.toUpperCase()) return name;
  const minor = new Set(["de", "del", "la", "las", "los", "el", "al", "y", "e", "a"]);
  return name
    .toLowerCase()
    .split(" ")
    .map((w, i) => (i > 0 && minor.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}
