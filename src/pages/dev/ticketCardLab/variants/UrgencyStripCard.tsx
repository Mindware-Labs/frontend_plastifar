import { Building2, Check, Clock, Package, Pause, Tag, Timer, TriangleAlert, type LucideIcon } from "lucide-react";
import { SelectBox } from "../../../../components/ui/SelectBox";
import { formatActivityDate, formatSlaRemaining } from "../../../../lib/format";
import { formatTicketProductsSummary } from "../../../../lib/ticketProducts";
import { clientDotColor } from "../../../tickets/list/ticketListModel";
import { AssigneeCell, StatusCell } from "../../../tickets/ticketCells";
import { cardButtonProps, cardFrameClass } from "./cardBehavior";
import { CopyCodeButton, ReadOnlyMark, type TicketCardVariantProps } from "./variantParts";

type SlaTone = ReturnType<typeof formatSlaRemaining>["tone"];

/** La franja solo toma color cuando hay prisa o cierre; en plazo se queda en el gris del lienzo. */
const STRIP_TONE: Record<SlaTone, string> = {
  overdue: "border-red-100 bg-red-50 text-red-700",
  warning: "border-amber-100 bg-amber-50 text-amber-800",
  ok: "border-line bg-canvas text-subtle",
  paused: "border-line bg-canvas text-faint",
  completed: "border-emerald-100 bg-emerald-50/70 text-emerald-800",
};

const STRIP_ICON: Record<SlaTone, LucideIcon> = {
  overdue: TriangleAlert,
  warning: Timer,
  ok: Timer,
  paused: Pause,
  completed: Check,
};

const PRIORITY_TONE: Record<string, string> = {
  emergencia: "font-bold text-red-700",
  alta: "font-semibold text-amber-800",
  baja: "font-medium text-faint",
};

function slaLabel(text: string) {
  if (text === "Sin SLA") return "Sin compromiso de resolución";
  if (text === "Cancelado") return "Sin SLA · cancelado";
  return text;
}

interface MetaLineProps {
  icon: LucideIcon;
  value: string | null;
  empty: string;
  extra?: string;
  title?: string;
}

function MetaLine({ icon: Icon, value, empty, extra, title }: MetaLineProps) {
  return (
    <div className="flex h-[18px] min-w-0 items-center gap-1.5" title={title ?? value ?? empty}>
      <Icon aria-hidden className="size-3 shrink-0 text-faint" />
      <span className={`truncate text-[12px] leading-[18px] ${value ? "text-subtle" : "text-faint"}`}>{value ?? empty}</span>
      {extra && (
        <span className="shrink-0 rounded-pill bg-fill px-1.5 font-heading text-[10px] font-bold leading-[16px] tabular-nums text-subtle">
          {extra}
        </span>
      )}
    </div>
  );
}

/** Propuesta A: SLA y prioridad salen de la caja de datos a una franja propia, a ancho completo. */
export function UrgencyStripCard({ ticket: t, checked, department, onToggleSelect, onOpen }: TicketCardVariantProps) {
  const sla = formatSlaRemaining(t.resolutionDueAt, Boolean(t.pausedAt), t.status, t.closedAt);
  const activity = formatActivityDate(t.lastActivityAt);
  const client = t.clientName && t.clientName !== "Sin cliente" ? t.clientName : null;
  const clientCode = t.clientCode && t.clientCode !== "-" ? t.clientCode : null;
  const topic = t.topicName?.trim() ? t.topicName : null;
  const products = t.products ?? [];
  const priorityNorm = t.priority.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const StripIcon = STRIP_ICON[sla.tone];

  return (
    <article
      {...cardButtonProps(t, onOpen)}
      data-checked={checked || undefined}
      className={`group relative flex min-w-0 flex-col overflow-hidden rounded-card border bg-white outline-none transition-all duration-180 ${cardFrameClass(checked)}`}
    >
      <div className="flex flex-col px-4 pt-4 pb-3">
        <div className="flex h-6 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <SelectBox checked={checked} label={`Seleccionar ${t.number}`} onToggle={() => onToggleSelect(t.id)} />
            <span className="truncate font-heading text-[12.5px] font-bold tabular-nums tracking-[0.01em] text-subtle">
              {t.number}
            </span>
            <CopyCodeButton number={t.number} />
            {t.accessLevel === "readOnly" && <ReadOnlyMark />}
          </div>
          <StatusCell status={t.status} />
        </div>

        <h3
          className="mt-2.5 line-clamp-2 h-10 font-heading text-[14px] font-bold leading-[20px] tracking-[-0.012em] text-ink transition-colors group-hover:text-brand-red"
          title={t.subject}
        >
          {t.subject}
        </h3>

        <div
          className="mt-2 flex h-5 min-w-0 items-center gap-1.5"
          title={client ? `${client}${clientCode ? ` (#${clientCode})` : ""}` : "Sin cliente asignado"}
        >
          <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${client ? clientDotColor(client) : "bg-zinc-300"}`} />
          <span className={`truncate text-[13px] leading-5 ${client ? "font-semibold text-ink" : "text-faint"}`}>
            {client ?? "Sin cliente"}
          </span>
          {clientCode && <span className="shrink-0 text-[11.5px] tabular-nums text-faint">#{clientCode}</span>}
        </div>

        <div className="mt-2.5 flex flex-col gap-1">
          <MetaLine icon={Building2} value={department} empty="Sin departamento" />
          <MetaLine icon={Tag} value={topic} empty="Sin motivo" />
          <MetaLine
            icon={Package}
            value={products[0]?.productName ?? null}
            empty="Sin productos"
            extra={products.length > 1 ? `+${products.length - 1}` : undefined}
            title={formatTicketProductsSummary(products) ?? undefined}
          />
        </div>
      </div>

      <div className={`flex h-9 items-center justify-between gap-3 border-y px-4 ${STRIP_TONE[sla.tone]}`}>
        <span className="inline-flex min-w-0 items-center gap-1.5 text-[12px] font-semibold tabular-nums">
          <StripIcon aria-hidden className="size-3.5 shrink-0" strokeWidth={2.25} />
          <span className="truncate">{slaLabel(sla.text)}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px]">
          <span className="font-heading text-[10px] font-bold uppercase tracking-[0.06em] text-faint">Prioridad</span>
          <span className={PRIORITY_TONE[priorityNorm] ?? "font-medium text-zinc-700"}>{t.priority}</span>
        </span>
      </div>

      <div className="flex h-10 items-center justify-between gap-3 px-4">
        <div className="min-w-0 flex-1">
          <AssigneeCell id={t.assignedStaffId} name={t.assignedStaffName} />
        </div>
        <span
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[12px] font-medium tabular-nums leading-none text-subtle"
          title={`Última actividad: ${activity.full}`}
        >
          <Clock aria-hidden className="size-3 shrink-0 text-faint" />
          {activity.compact}
        </span>
      </div>
    </article>
  );
}
