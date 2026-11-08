import { Clock, Package } from "lucide-react";
import { SelectBox } from "../../../../components/ui/SelectBox";
import { formatActivityDate, formatSlaRemaining } from "../../../../lib/format";
import { formatTicketProductsSummary } from "../../../../lib/ticketProducts";
import { clientDotColor } from "../../../tickets/list/ticketListModel";
import { AssigneeCell, CardPriorityStatus, SlaCell } from "../../../tickets/ticketCells";
import { cardButtonProps, cardFrameClass } from "./cardBehavior";
import { CopyCodeButton, ReadOnlyMark, type TicketCardVariantProps } from "./variantParts";

const Dot = () => <span aria-hidden className="shrink-0 text-zinc-300">·</span>;

/** Propuesta B: un tercio más baja; departamento, motivo y productos comparten una línea de contexto. */
export function CompactCard({ ticket: t, checked, department, onToggleSelect, onOpen }: TicketCardVariantProps) {
  const sla = formatSlaRemaining(t.resolutionDueAt, Boolean(t.pausedAt), t.status, t.closedAt);
  const activity = formatActivityDate(t.lastActivityAt);
  const client = t.clientName && t.clientName !== "Sin cliente" ? t.clientName : null;
  const clientCode = t.clientCode && t.clientCode !== "-" ? t.clientCode : null;
  const topic = t.topicName?.trim() ? t.topicName : null;
  const products = t.products ?? [];
  const productsSummary = formatTicketProductsSummary(products);
  const context = [department, topic].filter((part): part is string => Boolean(part));

  return (
    <article
      {...cardButtonProps(t, onOpen)}
      data-checked={checked || undefined}
      className={`group relative flex min-w-0 flex-col rounded-card border bg-white px-3.5 pt-3 pb-1 outline-none transition-all duration-180 ${cardFrameClass(checked)}`}
    >
      <div className="flex h-6 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <SelectBox checked={checked} label={`Seleccionar ${t.number}`} onToggle={() => onToggleSelect(t.id)} />
          <span className="truncate font-heading text-[12px] font-bold tabular-nums tracking-[0.01em] text-subtle">{t.number}</span>
          <CopyCodeButton number={t.number} />
          {t.accessLevel === "readOnly" && <ReadOnlyMark />}
        </div>
        <CardPriorityStatus priority={t.priority} status={t.status} />
      </div>

      <h3
        className="mt-1.5 line-clamp-2 h-9 font-heading text-[13px] font-bold leading-[18px] tracking-[-0.01em] text-ink transition-colors group-hover:text-brand-red"
        title={t.subject}
      >
        {t.subject}
      </h3>

      <div className="mt-1.5 flex h-5 min-w-0 items-center justify-between gap-2">
        <span
          className="flex min-w-0 items-center gap-1.5"
          title={client ? `${client}${clientCode ? ` (#${clientCode})` : ""}` : "Sin cliente asignado"}
        >
          <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${client ? clientDotColor(client) : "bg-zinc-300"}`} />
          <span className={`truncate text-[12.5px] leading-5 ${client ? "font-semibold text-ink" : "text-faint"}`}>
            {client ?? "Sin cliente"}
          </span>
          {clientCode && <span className="shrink-0 text-[11px] tabular-nums text-faint">#{clientCode}</span>}
        </span>
        <span className="flex shrink-0 items-center" title="Compromiso SLA">
          <SlaCell sla={sla} />
        </span>
      </div>

      <div
        className="flex h-5 min-w-0 items-center gap-1.5 text-[11.5px] leading-5 text-subtle"
        title={[...context, productsSummary].filter(Boolean).join(" · ") || "Sin departamento, motivo ni productos"}
      >
        {context.length === 0 && <span className="truncate text-faint">Sin departamento ni motivo</span>}
        {context.map((part, i) => (
          <span key={i} className="contents">
            {i > 0 && <Dot />}
            <span className="min-w-0 truncate">{part}</span>
          </span>
        ))}
        {products.length > 0 && (
          <>
            <Dot />
            <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
              <Package aria-hidden className="size-3 text-faint" />
              {products.length}
            </span>
          </>
        )}
      </div>

      <div className="mt-2 flex h-8 items-center justify-between gap-3 border-t border-line-soft">
        <div className="min-w-0 flex-1">
          <AssigneeCell id={t.assignedStaffId} name={t.assignedStaffName} />
        </div>
        <span
          className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11.5px] font-medium tabular-nums leading-none text-subtle"
          title={`Última actividad: ${activity.full}`}
        >
          <Clock aria-hidden className="size-3 shrink-0 text-faint" />
          {activity.compact}
        </span>
      </div>
    </article>
  );
}
